"""Rebuild the graph from the published results.json. Requires matplotlib/numpy."""
from pathlib import Path
import json
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np

HERE=Path(__file__).resolve().parent
data=json.loads((HERE.parent/'data/results.json').read_text())
order=['ATE','ATE-3D','IoU','L2','Chamfer','SI-MSE','SSIM','LPIPS','IdDrift','BGDrift']
labels=[f"{data['metric_labels'][k]}  ({k})" for k in order]
series=[]
for arm in ['F_finetuned','S_single','R_recurrent']:
    series.append([data['metrics'][k]['comparisons'][f'{arm}-minus-N_native']['relative_improvement_percent'] for k in order])
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':12,'svg.fonttype':'none','pdf.fonttype':42,'axes.spines.top':False,'axes.spines.right':False,'axes.spines.left':False})
fig,ax=plt.subplots(figsize=(12,9.5),facecolor='#fffefa')
ax.set_facecolor('#fffefa')
y=np.arange(len(order)); height=.23
# Okabe-Ito palette, with explicit legend and printed values.
colors=['#0072B2','#009E73','#CC79A7']
for j,(name,vals,color) in enumerate(zip(['Fine-tuned vs native','Single workspace vs native','Recurrent vs native'],series,colors)):
    offset=(j-1)*.25
    ax.barh(y+offset,vals,height=height,color=color,label=name,zorder=3)
    for n,v in enumerate(vals):
        ax.text(v+(1.1 if v>=0 else -1.1),n+offset,f'{v:+.1f}%',ha='left' if v>=0 else 'right',va='center',fontsize=10.5,color='#243b38')
ax.axvline(0,color='#71847c',linewidth=1,zorder=2)
ax.set_yticks(y,labels,fontsize=11)
ax.invert_yaxis();ax.set_xlim(-24,76)
ax.set_xticks([-20,0,20,40,60],['−20%','0','+20%','+40%','+60%'])
ax.grid(axis='x',color='#dfe5dd',linewidth=.7,zorder=0)
ax.tick_params(axis='y',length=0,pad=12);ax.tick_params(axis='x',length=0,pad=9,labelsize=10)
ax.spines['bottom'].set_visible(False)
ax.set_xlabel('Relative change in metric mean   ← worse     better →',fontsize=11,labelpad=13,color='#526965')
ax.legend(loc='lower left',bbox_to_anchor=(-.40,1.035),ncol=3,frameon=False,fontsize=10.5)
fig.text(.36,.91,'100 matched cases per metric; identity drift uses 68.',fontsize=10,color='#526965')
fig.subplots_adjust(left=.36,right=.96,top=.89,bottom=.13)
for ext in ['svg','pdf','png']:
    fig.savefig(HERE/f'relative-improvements.{ext}',dpi=300,facecolor=fig.get_facecolor(),metadata={'Creator':'Simulator workspace results'})
plt.close(fig)

# A separate compact layout preserves readable labels on phones.
fig,ax=plt.subplots(figsize=(4.4,8.4),facecolor='#fffefa')
ax.set_facecolor('#fffefa')
for j,(vals,color) in enumerate(zip(series,colors)):
    offset=(j-1)*.25
    ax.barh(y+offset,vals,height=.23,color=color,zorder=3)
    for n,v in enumerate(vals):
        ax.text(v+(1.5 if v>=0 else -1.5),n+offset,f'{v:+.1f}',ha='left' if v>=0 else 'right',va='center',fontsize=8,color='#243b38')
ax.axvline(0,color='#71847c',linewidth=.8)
ax.set_yticks(y,order,fontsize=10);ax.invert_yaxis();ax.set_xlim(-31,85)
ax.set_xticks([-20,0,20,40,60],['−20%','0','20%','40%','60%'])
ax.grid(axis='x',color='#dfe5dd',linewidth=.6,zorder=0)
ax.tick_params(axis='both',length=0,pad=7,labelsize=9);ax.spines['bottom'].set_visible(False)
ax.set_xlabel('← worse     Relative improvement (%)     better →',fontsize=8,labelpad=12)
fig.text(.19,.965,'● Fine-tuned',color=colors[0],fontsize=10)
fig.text(.19,.932,'● Single workspace',color=colors[1],fontsize=10)
fig.text(.19,.899,'● Recurrent workspace',color=colors[2],fontsize=10)
fig.text(.19,.870,'100 cases; identity: 68',color='#526965',fontsize=8)
fig.subplots_adjust(left=.22,right=.98,top=.84,bottom=.09)
fig.savefig(HERE/'relative-improvements-mobile.svg',facecolor=fig.get_facecolor())
plt.close(fig)
