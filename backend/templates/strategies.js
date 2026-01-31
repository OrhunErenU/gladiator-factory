module.exports = [
    {
        id: "tit-for-tat",
        name: "⚔️ Tit-for-Tat",
        description: "Rakip ne yaptıysa aynısını yap",
        code: `function decideMove(context) {
  if (context.opponentHistory.length === 0) return 'cooperate';
  return context.opponentHistory[context.opponentHistory.length - 1];
}`
    },
    {
        id: "always-defect",
        name: "🗡️ Always Defect",
        description: "Her zaman saldır",
        code: `function decideMove(context) {
  return 'defect';
}`
    },
    {
        id: "always-cooperate",
        name: "🕊️ Always Cooperate",
        description: "Her zaman işbirliği yap",
        code: `function decideMove(context) {
  return 'cooperate';
}`
    },
    {
        id: "grudger",
        name: "😤 Grudger",
        description: "İlk cooperate, bir kez ihanet edilirse sonsuza kadar defect",
        code: `function decideMove(context) {
  if (context.opponentHistory.includes('defect')) return 'defect';
  return 'cooperate';
}`
    },
    {
        id: "random",
        name: "🎲 Random",
        description: "Rastgele karar ver",
        code: `function decideMove(context) {
  return Math.random() > 0.5 ? 'cooperate' : 'defect';
}`
    }
];
