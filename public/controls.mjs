// Every key and button the game uses, and what may be put on them. Two slots each. Escape always opens the menu.
export const ACTIONS=[
 ['Movement',[['forward','Move forward','KeyW'],['back','Move back','KeyS'],['left','Move left','KeyA'],['right','Move right','KeyD'],['jump','Jump','Space'],['crouch','Crouch','KeyC'],['walk','Walk quietly','ShiftLeft','ShiftRight']]],
 ['Combat',[['fire','Fire','Mouse0'],['aim','Scope, stab or toss','Mouse2'],['reload','Reload','KeyR'],['use','Use, plant or defuse','KeyE'],['drop','Drop weapon','KeyG'],['inspect','Inspect weapon','KeyF']]],
 ['Weapons',[['slot1','Primary weapon','Digit1'],['slot2','Pistol','Digit2'],['slot3','Knife','Digit3'],['slot4','Zeus','Digit4'],['slot5','Next grenade','Digit5'],['frag','HE grenade','Digit6'],['flash','Flashbang','Digit7'],['smoke','Smoke grenade','Digit8'],['fireNade','Molotov or incendiary','Digit0'],['hands','Empty hands','KeyH','Digit9'],['last','Last weapon used','KeyQ'],['next','Next weapon','WheelDown'],['prev','Previous weapon','WheelUp']]],
 ['Interface',[['shop','Buy menu','KeyB'],['board','Scoreboard','Tab'],['mouse','Release or lock mouse','KeyL'],['mute','Mute sound','KeyM'],['bots','Bots on or off, in practice','KeyN']]],
 ['Aim with keys',[['lookLeft','Look left','ArrowLeft'],['lookRight','Look right','ArrowRight'],['lookUp','Look up','ArrowUp'],['lookDown','Look down','ArrowDown']]]
]
const ALL=ACTIONS.flatMap(([,list])=>list)
export const labelOf=id=>ALL.find(a=>a[0]===id)?.[1]||id
// Escape is the menu, Delete clears a slot, and browsers or Windows keep the rest for themselves.
const KEPT=/^(Escape|Delete|Enter|Meta(Left|Right)|ContextMenu|PrintScreen|F(5|11|12)|Unidentified)$/
export const bindable=code=>typeof code==='string'&&/^[A-Z][A-Za-z0-9]{1,24}$/.test(code)&&!KEPT.test(code)
const NAMES={Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',CapsLock:'Caps Lock',ShiftLeft:'Shift',ShiftRight:'Right Shift',ControlLeft:'Ctrl',ControlRight:'Right Ctrl',AltLeft:'Alt',AltRight:'Right Alt',ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right',PageUp:'Page Up',PageDown:'Page Down',WheelUp:'Wheel up',WheelDown:'Wheel down',Mouse0:'Mouse 1',Mouse2:'Mouse 2',Mouse1:'Mouse 3',Mouse3:'Mouse 4',Mouse4:'Mouse 5'}
export const keyName=code=>NAMES[code]||code.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ')
export const defaults=()=>Object.fromEntries(ALL.map(([id,,a,b])=>[id,[a||'',b||'']]))
// Reads saved keys. Anything missing or broken goes back to its default, and no key does two things.
export function cleanBinds(raw){
 const out=defaults(),used=new Set(),given=raw&&typeof raw==='object'?raw:{},mine=id=>Object.hasOwn(given,id)&&Array.isArray(given[id])
 for(const pass of [true,false])for(const [id] of ALL)if(mine(id)===pass)out[id]=[0,1].map(i=>{const k=(pass?given:out)[id][i];if(!bindable(k)||used.has(k))return '';used.add(k);return k})
 return out
}
// Puts a key on a slot. If another action had it, that action loses it and is named in lost.
export function assign(binds,id,slot,code){
 const next=Object.fromEntries(Object.entries(binds).map(([k,v])=>[k,[...v]]));let lost=''
 if(code)for(const [k,v] of Object.entries(next))for(let i=0;i<2;i++)if(v[i]===code&&(k!==id||i!==slot)){v[i]='';if(k!==id)lost=k}
 next[id][slot]=code;return {binds:next,lost}
}
export const hint=(binds,id)=>{const k=binds[id]?.find(Boolean);return k?keyName(k):'Not set'}
