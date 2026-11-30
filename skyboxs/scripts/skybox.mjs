#!/usr/bin/env node
// Dependency-free geometry and sizing helpers. No art generation or pack mutation.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export const rotations = [[0,0],[0,90],[0,180],[0,270],[90,0],[-90,0]];
const finitePositive = (n, label) => {
  if (!Number.isFinite(n) || n <= 0) throw Error(`${label} must be positive and finite`);
};
const integer = (n, label, min = 1) => {
  if (!Number.isSafeInteger(n) || n < min) throw Error(`${label} must be an integer >= ${min}`);
};

// Projection coordinates for the documented Bedrock plane rotations.
export function faceDirection(face, u, v) {
  integer(face, 'face', 0);
  if (face > 5 || !Number.isFinite(u) || !Number.isFinite(v)) throw Error('Invalid face/UV');
  const [pitch,yaw] = rotations[face].map(a => -a*Math.PI/180);
  const x=2*u-1, y=1-2*v, z=-1;
  const yy=y*Math.cos(pitch)-z*Math.sin(pitch), zz=y*Math.sin(pitch)+z*Math.cos(pitch);
  const d=[x*Math.cos(yaw)+zz*Math.sin(yaw), yy, -x*Math.sin(yaw)+zz*Math.cos(yaw)];
  const length=Math.hypot(...d);
  return d.map(a=>a/length);
}

export function budget({tile=128,frames=48,columns=8}={}) {
  integer(tile,'tile',8); integer(frames,'frames'); integer(columns,'columns');
  if (columns > frames) throw Error('columns cannot exceed frames');
  const rows=Math.ceil(frames/columns), width=3*tile*columns, height=2*tile*rows;
  const bytes=width*height*4;
  if (!Number.isSafeInteger(bytes)) throw Error('Atlas size exceeds safe integer precision');
  return {tile,frames,columns,rows,width,height,unusedCells:rows*columns-frames,
    rgba8Bytes:bytes,rgba8MiB:bytes/2**20,withMipmapsApproxMiB:bytes*4/3/2**20,
    note:'Decoded RGBA8 estimate, not file size, device compatibility or measured GPU allocation.'};
}

export function geometry({id='geometry.example.sky',tile=128,radius=80,maxScale=1,cameraMargin=48}={}) {
  if (!/^geometry\.[a-z0-9_]+(?:\.[a-z0-9_]+)+$/.test(id)) throw Error('Use geometry.namespace.name');
  integer(tile,'tile',8); finitePositive(radius,'radius'); finitePositive(maxScale,'maxScale');
  if (!Number.isFinite(cameraMargin) || cameraMargin<0) throw Error('cameraMargin must be finite and >= 0');
  const extent=radius*16;
  // Rotation-safe bounds, in blocks, including the largest allowed camera offset.
  const bound=2*(Math.sqrt(3)*radius*maxScale+cameraMargin);
  if (!Number.isFinite(extent) || !Number.isFinite(bound)) throw Error('Geometry dimensions overflow');
  const cubes=rotations.map(([pitch,yaw],face)=>({
    origin:[-extent,-extent,-extent],size:[extent*2,extent*2,0],pivot:[0,0,0],rotation:[pitch,yaw,0],
    uv:{south:{uv:[(face%3)*tile+2.5,Math.floor(face/3)*tile+2.5],uv_size:[tile-5,tile-5]}}
  }));
  return {format_version:'1.12.0','minecraft:geometry':[{
    description:{identifier:id,texture_width:tile*3,texture_height:tile*2,
      visible_bounds_width:bound,visible_bounds_height:bound,visible_bounds_offset:[0,0,0]},
    bones:[{name:'sky_anchor',pivot:[0,0,0]},
      {name:'sky',parent:'sky_anchor',pivot:[0,0,0],cubes}]
  }]};
}

function selfTest() {
  assert.deepEqual(budget({tile:256,frames:96,columns:8}),{
    tile:256,frames:96,columns:8,rows:12,width:6144,height:6144,unusedCells:0,
    rgba8Bytes:150994944,rgba8MiB:144,withMipmapsApproxMiB:192,
    note:'Decoded RGBA8 estimate, not file size, device compatibility or measured GPU allocation.'});
  assert.equal(budget({frames:10,columns:4}).unusedCells,2);
  assert.throws(()=>budget({frames:0})); assert.throws(()=>geometry({radius:-1}));
  const model=geometry()['minecraft:geometry'][0];
  assert.equal(model.bones[1].parent,'sky_anchor');
  assert.equal(model.bones[1].cubes.length,6);
  assert.ok(model.description.visible_bounds_width/2>=80*Math.sqrt(3)+48);
  // Every edge has exactly one matching edge, possibly in reversed order.
  const edgeUV=[t=>[0,t],t=>[1,t],t=>[t,0],t=>[t,1]];
  const samples=[0,.17,.5,.83,1];
  const edges=rotations.flatMap((_,f)=>edgeUV.map(fn=>samples.map(t=>faceDirection(f,...fn(t)))));
  const same=(a,b)=>a.every((d,i)=>d.every((x,k)=>Math.abs(x-b[i][k])<1e-10));
  for(let i=0;i<edges.length;i++) {
    assert.equal(edges.filter((edge,j)=>i!==j && (same(edges[i],edge)||same(edges[i],[...edge].reverse()))).length,1);
  }
  const centers=rotations.map((_,f)=>faceDirection(f,.5,.5));
  assert.equal(new Set(centers.map(d=>d.map(n=>Math.round(n)).join(','))).size,6);
  console.log('PASS: six directions, 12 paired continuous edges, geometry bounds, atlas sizing and invalid inputs. Not a Minecraft runtime test.');
}

export function main(args=process.argv.slice(2)) {
  const [mode,...rest]=args;
  if(mode==='self-test') { if(rest.length) throw Error('self-test takes no arguments'); return selfTest(); }
  if(!['budget','geometry'].includes(mode)) throw Error('Use self-test, budget or geometry; see README.md');
  const allowed=mode==='budget'?['tile','frames','columns']:['out','id','tile','radius','max-scale','camera-margin'];
  const options={};
  for(let i=0;i<rest.length;i+=2) {
    const key=rest[i].replace(/^--/,'');
    if(!rest[i].startsWith('--') || !allowed.includes(key) || rest[i+1]===undefined || key in options) throw Error(`Invalid option: ${rest[i]}`);
    options[key]=['out','id'].includes(key)?rest[i+1]:Number(rest[i+1]);
  }
  if(mode==='budget') return console.log(JSON.stringify(budget(options),null,2));
  if(!options.out) throw Error('geometry requires --out; existing files are never overwritten');
  const value=geometry({id:options.id,tile:options.tile,radius:options.radius,
    maxScale:options['max-scale'],cameraMargin:options['camera-margin']});
  fs.writeFileSync(options.out,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  console.log(`Created ${options.out}. Reproject with u=(pixelX-2)/(tile-5), v=(pixelY-2)/(tile-5), including padding.`);
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
}
