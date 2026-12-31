"""Build residents. Usage from repo root: BLENDER=/path/blender [ONLY=mama,papa] python3 tools/assets/rig/residents.py SOURCE TEMP.
Source GLBs: https://mint.gg/free-3d-models/download/{slug}.glb (CC0).
Joint landmarks are in Mint model space; the shared clips use a different bind pose.
"""
import json,sys,pathlib,subprocess
from glbio import load
src,tmp=map(pathlib.Path,sys.argv[1:3])
here=pathlib.Path(__file__).parent
tmp.mkdir(exist_ok=True,parents=True)
# slug, shoulder Y, head pivot, shoulder X, elbow X, wrist X, hip width/2, hip Y, wrist Y
actors={
 'mama':('woman-with-open-arms',.56,.675,.165,.45,.72,.09,.01,.48),
 'papa':('man-in-shorts',.585,.69,.2,.27,.31,.11,.0,-.03),
 'gran':('elderly-woman-character',.49,.595,.17,.23,.25,.11,-.055,-.04),
 'gramps':('elderly-man-character',.525,.61,.19,.265,.298,.11,-.04,-.04),
 'baker':('baker-character',.445,.525,.21,.315,.394,.13,-.105,-.012),
 'sailor':('man-in-raincoat',.55,.66,.183,.24,.285,.12,-.045,-.035),
 'kid':('anime-boy-with-black-hair',.54,.63,.15,.221,.278,.107,-.008,-.02),
 'man':('low-poly-young-man',.5,.598,.16,.354,.553,.102,-.065,.12),
 'woman':('low-poly-young-woman',.54,.63,.147,.32,.463,.09,-.04,.047),
 'visitor':('man-in-cardigan',.55,.662,.19,.255,.293,.111,-.04,-.035),
 'artist':('woman-in-sweater',.526,.625,.16,.209,.252,.095,-.045,-.05)
}
import os
only=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None; bl=os.environ.get('BLENDER')
for name,(slug,sy,hy,sx,ex,wx,hx,y,wy) in actors.items():
 if only and name not in only: continue
 f=src/(slug+'.glb')
 if name in ('mama','papa'):  # волосы родителей перекрашиваются: мама светло-русая, папа русый
  f2=tmp/(name+'-src.glb'); subprocess.run([sys.executable,here/'hair.py',f,f2,name],check=True); f=f2
 j={'Hips':[0,y,-.018],'Spine':[0,.13,-.02],'Chest':[0,.31,-.025],'Neck':[0,hy-.08,-.01],'Head':[0,hy,0]}
 for side,a in [('Left',1),('Right',-1)]:
  for k,v in {'UpperArm':[sx,sy,-.02],'LowerArm':[ex,(sy+wy)/2,-.035],'Hand':[wx,wy,.022],
              'UpperLeg':[hx,y-.025,-.016],'LowerLeg':[hx*1.14,(y-.86)/2,.01],'Foot':[hx*1.28,-.87,-.033]}.items():
   v[0]*=a
   j[side+k]=v
 jf=tmp/(name+'.json'); jf.write_text(json.dumps(j))
 sk=tmp/(name+'.glb')
 g,_=load(f); n=g['accessors'][g['meshes'][0]['primitives'][0]['indices']]['count']/3
 target=10500 if name in ('mama','papa') else 5400
 subprocess.run(([bl,'-b','-P',here/'skin.py','--'] if bl else [sys.executable,here/'skin.py'])+[f,jf,sk,str(min(1,target/n))],check=True)
 subprocess.run([sys.executable,here/'build_char.py',sk,f,jf,'public/chars/human_anims.glb',
                 'public/chars/'+name+'.glb','1.7',json.dumps({'tex':1024 if target>6000 else 512,'normal':False})],check=True)
