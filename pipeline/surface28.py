"""Orthophoto blending, derived landcover and model-shore distance channels."""
from geography import *
from PIL import ImageFilter
def texture():
 raw=Image.open('geo/stationTCI.png').convert('RGB').resize((3072,1536),Image.Resampling.LANCZOS)
 sat=np.asarray(raw).astype('f')/255.
 sat=255*(sat*.42+np.sqrt(sat)*.58)*[.94,.99,1]
 a=np.asarray(Image.open('south.webp').resize(raw.size,Image.Resampling.LANCZOS))
 rgb=np.clip(.44*a+.56*sat,0,255).astype('uint8')
 Image.fromarray(rgb).filter(ImageFilter.UnsharpMask(2,100,3)).save('south28.webp',quality=93)
 Image.open('earth.webp').filter(ImageFilter.UnsharpMask(2.8,109,2)).save('earth28.webp',quality=93)
 # 6 m per pixel. The blue channel is a distance to model banks, not sounding data.
 z,x=np.mgrid[-6141:12288:6,-6141:6144:6].astype('f')
 cover=np.load('geo/cover.npy')
 land=nd.map_coordinates(cover,[(42-40.98+z/111319.49)*12000-11*1024-.5,(117.94+x/84039.37-117)*12000-9*1024-.5],order=0,mode='nearest')
 water=Image.new('L',(2048,3072));ink=ImageDraw.Draw(water)
 for poly in urban['water']+south['water']:
  for i,r in enumerate(poly):ink.polygon([((u+6144)/6,(v+6144)/6) for u,v in r],255 if i==0 else 0)
 banks=nd.distance_transform_edt(np.asarray(water)>0)
 usage=np.stack([nd.gaussian_filter((land==40)*255.,1.08),nd.gaussian_filter((land==50)*255.,1.06),np.clip(banks*25-14,0,255)],axis=-1)
 print('Land use',np.unique(land,return_counts=True))
 Image.fromarray(usage.astype('uint8')).save('land28.webp',lossless=True)
if __name__=='__main__':texture()
