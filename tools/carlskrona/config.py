# Carlskrona Golfklubb, on the island of Almo: what the general builder (../course.py) needs to know.
NAME='Carlskrona Golfklubb, Almö';VAR='CARLSKRONA';OUT='carlskrona.js'
LA,LO=56.1591,15.4502                 # origin of the metre grid
HX,HY=800,700                         # half width and half height of the area, m
BBOX=(15.4365,56.1522,15.4639,56.166)
RING='276611657'                      # OpenStreetMap way: the club's boundary, used as the out of bounds line where it is not the shore
# hole, metres from the orange, red, blue, yellow and white tee, par, stroke index
CARD="""1 77 142 149 170 175 3 13|2 310 388 391 450 462 5 9|3 127 129 136 146 161 3 15|4 309 396 414 473 480 5 5|5 93 130 144 149 174 3 17|6 221 283 288 361 369 4 1|7 218 279 314 330 342 4 7|8 214 274 339 357 393 4 3|9 318 355 384 449 501 5 11|10 94 113 118 123 144 3 16|11 238 272 298 322 339 4 6|12 262 336 362 366 382 4 2|13 182 229 229 271 274 4 14|14 211 265 275 310 319 4 10|15 91 96 96 102 102 3 18|16 211 278 278 317 319 4 12|17 217 316 326 372 399 4 4|18 184 263 290 338 344 4 8"""
TEES=('orange','red','blue','yellow','white')
# ---- read by eye from the course guide, in its picture's own points ----
GUIDE={2:[(250,105),(297,960),(285,113),(300,145),(318,193),(337,207),(418,342)],5:[(355,180),(345,880),(300,145),(405,225)],6:[(318,110),(337,915),(355,115)],7:[(305,140),(290,940),(340,187),(440,335),(443,377),(460,425)],11:[(285,140),(275,925),(285,85),(320,112),(420,330),(430,380)]}
WALL=[(6,[(356,205),(352,400),(350,580)]),(11,[(265,735),(340,775)])]
DITCH=[(2,[(270,285),(375,390)]),(2,[(375,410),(290,520)]),(5,[(365,415),(280,512)]),(6,[(305,915),(340,975)]),(7,[(355,395),(345,480),(320,610)]),(7,[(290,725),(280,780),(325,860)]),(7,[(318,885),(328,935)]),(11,[(260,725),(335,760)])]
OOB=[];SPOT=[];VIA={}
SMALL=60                              # tees drawn smaller than this, m2, are made 2 m wider all round, to have room for a player
TOL=20                                # a tee this close to the card's length is used as it lies
