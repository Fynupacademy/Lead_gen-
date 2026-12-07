import sys,glob
from PIL import Image,ImageDraw
pre,out=sys.argv[1],sys.argv[2]; names=['top','side','front','rear']
ids=sorted({int(f.split('_w')[1].split('_')[0]) for f in glob.glob(f'../shots/{pre}_w*_top.png')})
if len(sys.argv)>3: ids=[int(x) for x in sys.argv[3].split(',')]
tiles=[]
for i in ids:
    ims=[Image.open(f'../shots/{pre}_w{i}_{n}.png') for n in names]
    w,h=ims[0].size; t=Image.new('RGB',(w*4,h)); 
    for k,im in enumerate(ims): t.paste(im,(k*w,0))
    ImageDraw.Draw(t).text((5,5),f'w{i}',fill=(255,0,0)); tiles.append(t)
W=tiles[0].width; H=tiles[0].height; s=0.5
sheet=Image.new('RGB',(int(W*s),int(H*s)*len(tiles)))
for k,t in enumerate(tiles): sheet.paste(t.resize((int(W*s),int(H*s))),(0,k*int(H*s)))
sheet.save(out); print(out,sheet.size)
