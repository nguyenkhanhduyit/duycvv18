"""Execute the actual Lua scripts with a local Lua 5.4 interpreter and an in-memory
Redis/cjson adapter. This tests script code, not actual Redis server semantics.
Requires liblua5.4 (Linux); no production connections or external packages.
"""
from ctypes import *
from ctypes.util import find_library
from pathlib import Path
import json, subprocess
root=Path(__file__).resolve().parents[2]
scripts=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {CMS_CAS} from './lib/cmsRevision.js';import {BLOG_INCREMENT,VISITOR_UPDATE} from './lib/atomicCounters.js';console.log(JSON.stringify({CMS_CAS,BLOG_INCREMENT,VISITOR_UPDATE}))"],cwd=root,text=True))
lib=find_library('lua5.4')
if not lib: raise SystemExit('BLOCKED: liblua5.4 unavailable')
lua=CDLL(lib); L=c_void_p; I=c_longlong
for name,rest,args in [('luaL_newstate',L,[]),('luaL_openlibs',None,[L]),('lua_close',None,[L]),('luaL_loadstring',c_int,[L,c_char_p]),('lua_pcallk',c_int,[L,c_int,c_int,c_int,c_longlong,c_void_p]),('lua_gettop',c_int,[L]),('lua_settop',None,[L,c_int]),('lua_type',c_int,[L,c_int]),('lua_tolstring',c_void_p,[L,c_int,POINTER(c_size_t)]),('lua_toboolean',c_int,[L,c_int]),('lua_tonumberx',c_double,[L,c_int,c_void_p]),('lua_pushnil',None,[L]),('lua_pushboolean',None,[L,c_int]),('lua_pushnumber',None,[L,c_double]),('lua_pushlstring',c_void_p,[L,c_char_p,c_size_t]),('lua_createtable',None,[L,c_int,c_int]),('lua_settable',None,[L,c_int]),('lua_rawseti',None,[L,c_int,I]),('lua_next',c_int,[L,c_int]),('lua_absindex',c_int,[L,c_int]),('lua_setglobal',None,[L,c_char_p]),('lua_setfield',None,[L,c_int,c_char_p]),('lua_pushcclosure',None,[L,c_void_p,c_int])]:
 f=getattr(lua,name);f.restype=rest;f.argtypes=args
CB=CFUNCTYPE(c_int,L)
def pop(l,n=1):lua.lua_settop(l,-n-1)
def get(l,i):
 t=lua.lua_type(l,i)
 if t==0:return None
 if t==1:return bool(lua.lua_toboolean(l,i))
 if t==3:
  n=lua.lua_tonumberx(l,i,None);return int(n) if n.is_integer() else n
 if t==4:
  length=c_size_t();ptr=lua.lua_tolstring(l,i,byref(length));return string_at(ptr,length.value).decode()
 if t==5:
  i=lua.lua_absindex(l,i);d={};lua.lua_pushnil(l)
  while lua.lua_next(l,i):
   value=get(l,-1);key=get(l,-2);d[key]=value;pop(l)
  if d and all(type(k)==int for k in d) and set(d)==set(range(1,len(d)+1)):return [d[k] for k in range(1,len(d)+1)]
  return d
 raise ValueError('Unsupported Lua type')
def push(l,v):
 if v is None:lua.lua_pushnil(l)
 elif isinstance(v,bool):lua.lua_pushboolean(l,int(v))
 elif isinstance(v,(float,int)):lua.lua_pushnumber(l,v)
 elif isinstance(v,str):
  b=v.encode();lua.lua_pushlstring(l,b,len(b))
 elif isinstance(v,list):
  lua.lua_createtable(l,len(v),0)
  for i,x in enumerate(v,1):push(l,x);lua.lua_rawseti(l,-2,i)
 elif isinstance(v,dict):
  lua.lua_createtable(l,0,len(v))
  for k,x in v.items():push(l,k);push(l,x);lua.lua_settable(l,-3)
 else:raise ValueError(type(v))
def run(code,store,keys,args):
 l=lua.luaL_newstate();lua.luaL_openlibs(l);errors=[];callbacks=[]
 def cb(fn):
  @CB
  def wrapper(l):
   try:
    value=fn(*[get(l,i) for i in range(1,lua.lua_gettop(l)+1)]);push(l,value);return 1
   except Exception as e:errors.append(str(e));lua.lua_pushnil(l);return 1
  callbacks.append(wrapper);return cast(wrapper,c_void_p)
 def redis(cmd,*args):
  cmd=cmd.upper();key=args[0]
  if cmd=='GET':return store.get(key,False)
  if cmd=='SET':store[key]=args[1];return 'OK'
  if cmd=='INCR':store[key]=str(int(store.get(key,'0'))+1);return int(store[key])
  raise ValueError('Unexpected Redis command '+cmd)
 try:
  for name,methods in [('redis',{'call':redis}),('cjson',{'decode':json.loads,'encode':lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'))})]:
   lua.lua_createtable(l,0,len(methods))
   for k,fn in methods.items():lua.lua_pushcclosure(l,cb(fn),0);lua.lua_setfield(l,-2,k.encode())
   lua.lua_setglobal(l,name.encode())
  for k,v in [('KEYS',keys),('ARGV',args)]:push(l,v);lua.lua_setglobal(l,k.encode())
  status=lua.luaL_loadstring(l,code.encode());assert status==0,get(l,-1)
  status=lua.lua_pcallk(l,0,1,0,0,None);assert status==0,get(l,-1)
  assert not errors,errors
  return get(l,-1)
 finally:lua.lua_close(l)
store={'website_data':'{"hero":{"title1":"old"}}'};old=store['website_data'];new='{"_cmsRevision":"r1","hero":{"title1":"new"}}'
assert run(scripts['CMS_CAS'],store,['website_data','website_data:previous'],['legacy',new])==1
assert store['website_data']==new and store['website_data:previous']==old
assert run(scripts['CMS_CAS'],store,['website_data','website_data:previous'],['legacy','{}'])==0 and store['website_data']==new
print('PASS LUA-CAS-001 actual Lua code, legacy revision, backup, conflict; mock Redis commands')
store={'views':'{"old":7}'}
for i in range(25):assert run(scripts['BLOG_INCREMENT'],store,['views'],['old','3'])==8+i
assert json.loads(store['views'])['old']==32
for i in range(10):assert run(scripts['BLOG_INCREMENT'],store,['views','dedupe'],['old','3'])==33
assert json.loads(store['views'])['old']==33
print('PASS LUA-VIEW-001 actual Lua code, legacy count preserved, 25 increments and retry dedupe')
store={'total':'10','online':'{"stale":1}'}
for i in range(20):
 id='user'+str(i%5);run(scripts['VISITOR_UPDATE'],store,['total','online','tracked:'+id,'ping:'+id],['500000','track',id])
assert store['total']=='15' and len(json.loads(store['online']))==5 and 'stale' not in json.loads(store['online'])
assert run(scripts['VISITOR_UPDATE'],store,['total','online','tracked:user0','ping:user0'],['500001','ping','user0'])==0
print('PASS LUA-VIS-001 actual Lua code, visitor dedupe, online cleanup, cooldown')
print('RESULT 3/3 PASS; liblua 5.4, in-memory Redis/cjson adapter, not actual Redis')
