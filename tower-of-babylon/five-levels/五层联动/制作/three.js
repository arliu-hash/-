B.bind(()=>{
 const k=panel.dataset.key
 return {busy:game.active,task:game.walking?'正沿工坊前行':k==='up'?'绿藤通向空中花园':game.sealed?'翼牛铜印已收好':'工匠的邀约 · '+$('job').textContent,
 guide:game.walking?'停下':k==='up'&&game.sealed?'':game.sealed?'去升降台':$('hint').textContent.replace('带路去','去'),act:!panel.hidden?$('verb').textContent:'',extra:game.sealed&&!game.walking?'查看铜印':!game.sealed&&!game.walking&&k!=='up'?'直接去花园':''}
},()=>game.guide(),()=>trigger(),()=>game.sealed?$('order').click():game.guide(true))
