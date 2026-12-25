// frames = plate length; scale = internal resolution; n = sub-frames; g = [exposure, bloom, vignette, saturation]
const E={tDay:'tex/day8k.jpg',tNight:'tex/night8k.jpg',tCloud:'tex/8k_earth_clouds.jpg',tStars:'tex/8k_stars_milky_way.jpg'};
module.exports={
 s1:{frames:150,tex:E,n:4,g:[1,.55,.35,1.08]},
 s2:{frames:180,tex:E,n:3,g:[1,.55,.35,1.05]},
 s4a:{frames:120,n:3,g:[1.25,.5,.35,1.08]},
 s4b:{frames:120,n:3,g:[1.2,.55,.4,1.05]},
 s5:{frames:210,n:2,scale:.8,g:[1.25,.45,.42,1.08]},
 s6:{frames:210,tex:E,n:3,g:[1,.55,.3,1.08]},
 s7:{frames:240,n:3,scale:.8,g:[1.05,.6,.36,1.06]},
 s8a:{frames:135,tex:E,n:3,g:[1.05,.6,.14,1.06]},
 s3:{frames:240,n:2,seq:'frames/s3h/%.png',seqN:240,g:[1.15,.5,.32,1.05]},
 s8b:{frames:210,n:2,seq:'frames/s8h/%.png',seqN:210,g:[.82,.5,.45,1.06]},
};
