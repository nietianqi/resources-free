const en = {
  day: 'Day', cash: 'Cash', mood: 'Mood', tomorrow: 'Forecast', rain: 'Rain', mild: 'Mild', sun: 'Sunshine',
  price: 'Price of a cup', cups: 'Cups to make', flyers: 'Flyers', each: '{n} each', open: 'Open the café', next: 'Plan the next day', cost: 'Costs today: {n}, plus {rent} rent',
  machine: 'Better machine', machineInfo: 'Every cup costs 0.6 instead of 1', terrace: 'Terrace', terraceInfo: 'Many more guests in good weather', cake: 'Cake counter', cakeInfo: 'Guests accept higher prices',
  buy: 'Buy for {n}', owned: 'Yours', wanted: 'Guests', sold: 'Cups sold', income: 'Income', costs: 'Costs and rent', result: 'Result', soldOut: 'You ran out of coffee. Some guests left disappointed.', leftOver: '{n} cups were left over.', perfect: 'Almost exactly right!', season: 'The season is over',
};
type Texts = typeof en;
const zh: Texts = {
  day: '天数', cash: '资金', mood: '口碑', tomorrow: '天气预报', rain: '下雨', mild: '多云', sun: '晴天',
  price: '每杯价格', cups: '准备杯数', flyers: '传单', each: '每份 {n}', open: '开门营业', next: '安排下一天', cost: '今日成本 {n}，另付租金 {rent}',
  machine: '更好的咖啡机', machineInfo: '每杯成本从 1 降到 0.6', terrace: '露天座位', terraceInfo: '天气好时客人大增', cake: '蛋糕柜', cakeInfo: '客人能接受更高的价格',
  buy: '{n} 购买', owned: '已拥有', wanted: '来客', sold: '售出', income: '收入', costs: '成本和租金', result: '盈亏', soldOut: '咖啡卖完了，有些客人失望而归。', leftOver: '剩下了 {n} 杯。', perfect: '准备得刚刚好！', season: '本季结束',
};
const ja: Texts = {
  day: '日', cash: '所持金', mood: '評判', tomorrow: '天気予報', rain: '雨', mild: 'くもり', sun: '晴れ',
  price: '1杯の値段', cups: '用意する杯数', flyers: 'チラシ', each: '1つ {n}', open: '開店する', next: '翌日の準備へ', cost: '本日の費用 {n}、ほかに家賃 {rent}',
  machine: '高性能マシン', machineInfo: '1杯の原価が1から0.6に', terrace: 'テラス席', terraceInfo: '天気の良い日に客が大幅増', cake: 'ケーキ棚', cakeInfo: '高めの値段でも買ってもらえる',
  buy: '{n} で購入', owned: '購入済み', wanted: '来客', sold: '販売数', income: '売上', costs: '費用と家賃', result: '損益', soldOut: '売り切れです。がっかりして帰ったお客さんがいます。', leftOver: '{n}杯余りました。', perfect: 'ほぼぴったりです！', season: 'シーズン終了',
};
const es: Texts = {
  day: 'Día', cash: 'Caja', mood: 'Fama', tomorrow: 'Pronóstico', rain: 'Lluvia', mild: 'Nublado', sun: 'Sol',
  price: 'Precio por taza', cups: 'Tazas a preparar', flyers: 'Folletos', each: '{n} cada uno', open: 'Abrir el café', next: 'Planear el día siguiente', cost: 'Gastos de hoy: {n}, más {rent} de alquiler',
  machine: 'Mejor cafetera', machineInfo: 'Cada taza cuesta 0,6 en vez de 1', terrace: 'Terraza', terraceInfo: 'Muchos más clientes con buen tiempo', cake: 'Vitrina de tartas', cakeInfo: 'Los clientes aceptan precios más altos',
  buy: 'Comprar por {n}', owned: 'Comprado', wanted: 'Clientes', sold: 'Tazas vendidas', income: 'Ingresos', costs: 'Gastos y alquiler', result: 'Resultado', soldOut: 'Te quedaste sin café. Algunos clientes se fueron decepcionados.', leftOver: 'Sobraron {n} tazas.', perfect: '¡Casi exacto!', season: 'Fin de la temporada',
};
const pt: Texts = {
  day: 'Dia', cash: 'Caixa', mood: 'Fama', tomorrow: 'Previsão', rain: 'Chuva', mild: 'Nublado', sun: 'Sol',
  price: 'Preço da xícara', cups: 'Xícaras a preparar', flyers: 'Panfletos', each: '{n} cada', open: 'Abrir o café', next: 'Planejar o próximo dia', cost: 'Gastos de hoje: {n}, mais {rent} de aluguel',
  machine: 'Máquina melhor', machineInfo: 'Cada xícara custa 0,6 em vez de 1', terrace: 'Varanda', terraceInfo: 'Muito mais clientes com tempo bom', cake: 'Balcão de bolos', cakeInfo: 'Os clientes aceitam preços maiores',
  buy: 'Comprar por {n}', owned: 'Comprado', wanted: 'Clientes', sold: 'Xícaras vendidas', income: 'Receita', costs: 'Gastos e aluguel', result: 'Resultado', soldOut: 'O café acabou. Alguns clientes foram embora decepcionados.', leftOver: 'Sobraram {n} xícaras.', perfect: 'Quase na medida!', season: 'Fim da temporada',
};
export const texts = { en, zh, ja, es, pt };
