import type { Lang } from './config.ts';

/**
 * Short, factual texts for the About and Privacy pages. The ads and analytics sections appear only when
 * those services are configured. Have the privacy text reviewed before ads go live.
 */
interface Section { heading: string; text: string; when?: 'maker' | 'ads' | 'analytics' | 'contact' | 'external' }
interface Doc { title: string; description: string; sections: Section[] }

export const about: Record<Lang, Doc> = {
  en: { title: 'About', description: 'What this site is and how it works.', sections: [
    { heading: 'Small games, ready at once', text: 'We build light browser games that open quickly on a phone, a tablet or a computer. There is nothing to install and no account to create.' },
    { heading: 'How we choose', text: 'Every game is played by an editor before it goes up. The chart is ordered by hand and says so. We do not invent ratings or player numbers.' },
    { heading: 'Who makes this', text: 'The games and this site are made by', when: 'maker' },
    { heading: 'Contact', text: 'Questions, bug reports and license offers:', when: 'contact' } ] },
  zh: { title: '关于本站', description: '本站是什么，以及如何运作。', sections: [
    { heading: '打开就能玩的小游戏', text: '我们制作轻量的浏览器游戏，在手机、平板和电脑上都能快速打开。无需安装，也无需注册账号。' },
    { heading: '我们如何挑选', text: '每款游戏上架前都由编辑试玩。排行榜由人工排序，并会明确说明。我们不会编造评分或玩家数量。' },
    { heading: '由谁制作', text: '本站和站内自研游戏的制作者：', when: 'maker' },
    { heading: '联系我们', text: '问题咨询、错误反馈和授权合作：', when: 'contact' } ] },
  ja: { title: 'このサイトについて', description: 'このサイトの内容と仕組み。', sections: [
    { heading: 'すぐに遊べる小さなゲーム', text: 'スマホでもタブレットでもパソコンでも、すぐに開く軽いブラウザゲームを作っています。インストールもアカウント登録も必要ありません。' },
    { heading: '選び方', text: 'どのゲームも公開前に編集者が遊んで確認しています。ランキングは手作業で決めており、その旨を明記しています。評価やプレイ人数を作り上げることはありません。' },
    { heading: '制作者', text: 'このサイトとオリジナルゲームの制作：', when: 'maker' },
    { heading: 'お問い合わせ', text: 'ご質問、不具合の報告、ライセンスのご相談：', when: 'contact' } ] },
  es: { title: 'Acerca de', description: 'Qué es este sitio y cómo funciona.', sections: [
    { heading: 'Juegos pequeños, listos al momento', text: 'Creamos juegos ligeros para el navegador que se abren rápido en el celular, la tableta o la computadora. No hay nada que instalar ni cuentas que crear.' },
    { heading: 'Cómo elegimos', text: 'Un editor prueba cada juego antes de publicarlo. La lista se ordena a mano y así lo indicamos. No inventamos valoraciones ni cifras de jugadores.' },
    { heading: 'Quién hace este sitio', text: 'Este sitio y sus juegos propios son obra de', when: 'maker' },
    { heading: 'Contacto', text: 'Preguntas, avisos de errores y propuestas de licencia:', when: 'contact' } ] },
  pt: { title: 'Sobre', description: 'O que é este site e como funciona.', sections: [
    { heading: 'Jogos pequenos, prontos na hora', text: 'Criamos jogos leves para o navegador que abrem rápido no celular, no tablet ou no computador. Não há nada para instalar nem conta para criar.' },
    { heading: 'Como escolhemos', text: 'Um editor joga cada jogo antes da publicação. A lista é ordenada à mão, e avisamos isso. Não inventamos notas nem números de jogadores.' },
    { heading: 'Quem faz este site', text: 'Este site e os jogos próprios são feitos por', when: 'maker' },
    { heading: 'Contato', text: 'Dúvidas, avisos de erros e propostas de licença:', when: 'contact' } ] },
};

export const privacy: Record<Lang, Doc> = {
  en: { title: 'Privacy', description: 'What is stored, where it is stored and how to delete it.', sections: [
    { heading: 'Stored on your device', text: 'Favorites, recent games, best scores, saved games and your choice of language are kept in your browser. They are not sent to us. You can delete all of it on the My games page.' },
    { heading: 'Hosting', text: 'The site is delivered by Cloudflare, which processes technical data such as your IP address to serve pages and block attacks.' },
    { heading: 'Statistics', text: 'We count page views and game starts to see what works. This does not use cookies and does not identify you.', when: 'analytics' },
    { heading: 'Advertising', text: 'Ads are supplied by Google AdSense. Google and its partners may use cookies or similar identifiers to choose and measure ads. Where the law requires it, you are asked for consent first. You can change ad personalization at adssettings.google.com.', when: 'ads' },
    { heading: 'Games from other developers', text: 'Some games load from their developer’s own server, and that server receives your IP address. The game page names the developer.', when: 'external' },
    { heading: 'Contact', text: 'Privacy questions:', when: 'contact' } ] },
  zh: { title: '隐私', description: '保存哪些数据、保存在哪里，以及如何删除。', sections: [
    { heading: '保存在你的设备上', text: '收藏、最近玩过、最佳成绩、游戏存档和你选择的语言都保存在你的浏览器中，不会发送给我们。你可以在“我的游戏”页面全部删除。' },
    { heading: '网站托管', text: '本站由 Cloudflare 提供访问服务。为了传送页面和阻挡攻击，Cloudflare 会处理你的 IP 地址等技术数据。' },
    { heading: '统计', text: '我们统计页面浏览和游戏启动次数，用来了解哪些内容受欢迎。统计不使用 Cookie，也不会识别你的身份。', when: 'analytics' },
    { heading: '广告', text: '广告由 Google AdSense 提供。Google 及其合作伙伴可能使用 Cookie 或类似标识来选择和衡量广告。在法律要求的地区，会先征求你的同意。你可以在 adssettings.google.com 更改广告个性化设置。', when: 'ads' },
    { heading: '其他开发者的游戏', text: '部分游戏从开发者自己的服务器加载，该服务器会收到你的 IP 地址。游戏页面会标明开发者。', when: 'external' },
    { heading: '联系我们', text: '隐私相关问题：', when: 'contact' } ] },
  ja: { title: 'プライバシー', description: '保存されるデータ、保存場所、削除方法。', sections: [
    { heading: '端末に保存されるデータ', text: 'お気に入り、最近遊んだゲーム、ベストスコア、セーブデータ、選んだ言語はお使いのブラウザに保存され、当サイトには送信されません。「マイゲーム」のページですべて削除できます。' },
    { heading: 'ホスティング', text: '当サイトはCloudflareを通じて配信されています。ページの配信と攻撃の防止のため、IPアドレスなどの技術的なデータが処理されます。' },
    { heading: '統計', text: '改善のためにページ閲覧数とゲームの開始数を数えています。Cookieは使用せず、個人を特定しません。', when: 'analytics' },
    { heading: '広告', text: '広告はGoogle AdSenseが配信します。Googleとそのパートナーは、広告の選択と測定のためにCookieや類似の識別子を使用することがあります。法律で必要な地域では、事前に同意を確認します。広告のパーソナライズはadssettings.google.comで変更できます。', when: 'ads' },
    { heading: '他の開発者のゲーム', text: '一部のゲームは開発者のサーバーから読み込まれ、そのサーバーにIPアドレスが送信されます。開発者名はゲームページに記載しています。', when: 'external' },
    { heading: 'お問い合わせ', text: 'プライバシーに関するご質問：', when: 'contact' } ] },
  es: { title: 'Privacidad', description: 'Qué se guarda, dónde se guarda y cómo borrarlo.', sections: [
    { heading: 'Guardado en tu dispositivo', text: 'Los favoritos, los últimos juegos, los récords, las partidas y el idioma elegido se guardan en tu navegador. No se nos envían. Puedes borrarlo todo en la página Mis juegos.' },
    { heading: 'Alojamiento', text: 'El sitio se sirve a través de Cloudflare, que trata datos técnicos como tu dirección IP para entregar las páginas y bloquear ataques.' },
    { heading: 'Estadísticas', text: 'Contamos las visitas y los inicios de partida para saber qué funciona. No se usan cookies ni se te identifica.', when: 'analytics' },
    { heading: 'Publicidad', text: 'Los anuncios los proporciona Google AdSense. Google y sus socios pueden usar cookies o identificadores similares para elegir y medir anuncios. Donde la ley lo exige, antes se te pide consentimiento. Puedes cambiar la personalización en adssettings.google.com.', when: 'ads' },
    { heading: 'Juegos de otros desarrolladores', text: 'Algunos juegos se cargan desde el servidor de su desarrollador, que recibe tu dirección IP. La página del juego indica quién es.', when: 'external' },
    { heading: 'Contacto', text: 'Preguntas sobre privacidad:', when: 'contact' } ] },
  pt: { title: 'Privacidade', description: 'O que é salvo, onde fica salvo e como apagar.', sections: [
    { heading: 'Salvo no seu aparelho', text: 'Favoritos, jogos recentes, recordes, jogos salvos e o idioma escolhido ficam no seu navegador. Nada disso é enviado para nós. Você pode apagar tudo na página Meus jogos.' },
    { heading: 'Hospedagem', text: 'O site é entregue pela Cloudflare, que trata dados técnicos, como o seu endereço IP, para servir as páginas e bloquear ataques.' },
    { heading: 'Estatísticas', text: 'Contamos visitas e inícios de jogo para saber o que funciona. Isso não usa cookies e não identifica você.', when: 'analytics' },
    { heading: 'Publicidade', text: 'Os anúncios são fornecidos pelo Google AdSense. O Google e seus parceiros podem usar cookies ou identificadores parecidos para escolher e medir anúncios. Onde a lei exige, o seu consentimento é pedido antes. Você pode mudar a personalização em adssettings.google.com.', when: 'ads' },
    { heading: 'Jogos de outros desenvolvedores', text: 'Alguns jogos são carregados do servidor do próprio desenvolvedor, que recebe o seu endereço IP. A página do jogo informa quem é.', when: 'external' },
    { heading: 'Contato', text: 'Dúvidas sobre privacidade:', when: 'contact' } ] },
};
