// The kinds of control a page can ask for, and the tab every animal shares.
export const copy=o=>JSON.parse(JSON.stringify(o))
// path: where the number lives. does: what has to be made again when it moves.
export const number=(path,label,a,b,does,unit)=>({path,label,a,b,does,unit})
export const colour=(path,label,does)=>({path,label,does,colour:true})
export const choose=(names,on,go,o={})=>({names,on,go,...o})
const spots={'Lane at night':'lane','Blue night':'blue','Soft studio':'studio',Morning:'morning'}
export const lightTab=ui=>[
  ['Place',1,choose(Object.keys(spots),n=>ui.look.light.kind===spots[n],n=>{ui.look.light.kind=spots[n];ui.change('light')}),number('light.power','Brightness',.2,2,'light'),number('light.turn','Turn the light',-180,180,'light','°')]
]
// A copy of the animal a page starts from, with some of it changed.
export const vary=(base,o)=>{const s=copy(base);for(const [k,v] of Object.entries(o))s[k]=v&&typeof v==='object'?{...s[k],...v}:v;return s}
