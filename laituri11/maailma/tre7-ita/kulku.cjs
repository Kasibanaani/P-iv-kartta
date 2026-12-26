'use strict';
// Yhteinen testi lataa kummankin uuden ruudun ja kaikki kolme vanhaa.
// Aja lisäksi pohjoisen ja eteläisen tiehaaran vastakkaiset ajoradat.
const {drive}=require('../tre7-etela/kulku.cjs');
const inbound=[
 [[1775,4],[1555,80.9],[1528.5,93.2],[1485.2,108.6],[1430.1,124],[1200,202.6],[1191,205.7]],
 [[1796,562],[1582,478],[1573,473],[1519,455],[1463.2,431.2],[1386,402],[1200,330],[1191,326.5]],
 [[123.8,1180.7],[119.3,1028.7],[112.8,992],[112.8,953.8],[105.6,911.2],[100.2,880.6],[74.4,771.9],[64.4,735.1],[26.9,617.1],[17,600],[14,595]]
];
for(const route of inbound)drive(route);
