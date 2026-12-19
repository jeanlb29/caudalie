/* Caudalie — accords mets et vins : table de règles hors ligne.
   Chaque famille de plats décrit le vin qui lui va (couleur, corps, tanins, acidité, sucre),
   puis chaque vin du journal reçoit une note de compatibilité de 0 à 100. */
window.PAIR = (function(){
const N = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ');

/* traits des cépages : [corps, tanins, acidité] de 1 à 5 */
const GT = {
  'syrah':[4,4,3],'shiraz':[4,4,3],'grenache':[4,3,2],'mourvedre':[5,5,3],'cabernet sauvignon':[5,5,3],'merlot':[4,3,3],'cabernet franc':[3,3,4],
  'pinot noir':[2,2,4],'gamay':[2,2,4],'nebbiolo':[4,5,5],'sangiovese':[3,4,5],'tempranillo':[4,4,3],'malbec':[5,4,3],'cot':[5,4,3],'carignan':[4,4,3],
  'cinsault':[2,2,3],'tannat':[5,5,3],'zinfandel':[5,3,3],'primitivo':[5,3,3],'pinotage':[4,4,3],'barbera':[3,2,5],'nerello mascalese':[3,3,4],'poulsard':[1,1,4],'trousseau':[2,2,4],'mondeuse':[3,3,4],
  'chardonnay':[3,1,3],'sauvignon blanc':[2,1,5],'sauvignon':[2,1,5],'chenin blanc':[3,1,5],'chenin':[3,1,5],'riesling':[2,1,5],'viognier':[4,1,2],
  'marsanne':[4,1,2],'roussanne':[4,1,3],'gewurztraminer':[4,1,2],'pinot gris':[4,1,3],'semillon':[3,1,3],'melon de bourgogne':[1,1,4],'albarino':[2,1,5],
  'vermentino':[2,1,4],'gruner veltliner':[2,1,4],'savagnin':[3,1,5],'aligote':[1,1,5],'muscat':[2,1,2],'furmint':[3,1,5],'assyrtiko':[3,1,5],'petit manseng':[3,1,5],'gros manseng':[3,1,5],'jacquere':[1,1,4],'altesse':[2,1,4]
};
const DEF = {rouge:[3,3,3], blanc:[2,1,4], rose:[2,1,3], bulles:[2,1,5], spirit:[5,1,1]};

/* profil d'un vin : depuis la fiche (IA) sinon depuis les cépages */
function feat(w){
  const p = w.prof || {}, col = w.kind==='spirit' ? 'spirit' : (w.color || 'rouge');
  let g = null; const gs = (w.grapes||[]).map(x=>GT[N(x.n)]).filter(Boolean);
  if(gs.length) g = [0,1,2].map(i=>gs.reduce((a,b)=>a+b[i],0)/gs.length);
  const d = g || DEF[col] || DEF.rouge;
  const doux = /liquoreux|moelleux|doux|vendanges tardives|sauternes|jurancon|banyuls|maury|porto|rivesaltes|tokaj|selection de grains/.test(N([w.type,w.appellation,w.name].join(' ')));
  return {col, known: !!(gs.length || w.prof && Object.keys(w.prof).length || w.appellation || w.category), cat: w.category||'', body: p.corps||d[0], tan: col==='rouge' ? (p.tanins||d[1]) : 1, acid: p.acidite||d[2], sweet: p.sucre || (doux?4:1), oak: p.boise||2,
    txt: N([w.appellation, w.region, w.subregion, w.country, (w.grapes||[]).map(x=>x.n).join(' '), w.category, w.name].join(' '))};
}

/* familles de plats. col : affinité par couleur ; body/tan/sweet : plages ; acid : minimum ; plus : mots qui donnent un bonus */
const C = [
 {id:'grill', name:'Viande rouge grillée', kw:'boeuf,entrecote,cote de boeuf,steak,bavette,onglet,faux-filet,filet de boeuf,agneau,gigot,carre d agneau,cotelette,barbecue,grillade,burger,tartare,rumsteck,magret grille', col:{rouge:1,rose:.3}, body:[4,5], tan:[3,5], sweet:[1,2], plus:'syrah,cabernet,malbec,bordeaux,pauillac,saint-julien,cornas,saint-joseph,madiran,cahors,mendoza,ribera,napa',
  styles:'Rouges structurés : Syrah du Rhône nord, Bordeaux rive gauche, Malbec de Cahors ou d’Argentine.', why:'Le gras et les protéines de la viande assouplissent les tanins ; la grillade appelle un vin puissant.', ex:'Côte de bœuf, gigot d’agneau, entrecôte'},
 {id:'mijote', name:'Plat mijoté', kw:'bourguignon,daube,pot-au-feu,pot au feu,joue,ragout,civet,braise,blanquette de boeuf,boeuf carottes,osso buco,navarin,cassoulet,chili,lasagne,hachis,moussaka', col:{rouge:1}, body:[3,5], tan:[2,4], sweet:[1,2], plus:'bourgogne,pinot noir,grenache,chateauneuf,languedoc,corbieres,minervois,cotes du rhone,sangiovese,chianti,cahors,madiran',
  styles:'Rouges généreux mais souples : Bourgogne, Rhône sud, Languedoc, Chianti.', why:'Une sauce longue et concentrée veut un vin de même intensité, aux tanins fondus.', ex:'Bœuf bourguignon, daube, cassoulet'},
 {id:'gibier', name:'Gibier et canard', kw:'chevreuil,sanglier,lievre,canard,magret,pigeon,biche,cerf,faisan,perdreau,caille,gibier,confit', col:{rouge:1}, body:[3,5], tan:[3,5], sweet:[1,2], plus:'syrah,pinot noir,nebbiolo,barolo,hermitage,cote-rotie,cornas,pommard,gevrey,madiran,mourvedre,bandol,pomerol',
  styles:'Rouges de caractère, si possible avec un peu d’âge : Côte-Rôtie, Gevrey-Chambertin, Barolo, Madiran.', why:'Les notes animales et terreuses d’un vin évolué répondent à la chair sauvage.', ex:'Magret de canard, civet de chevreuil, pigeon rôti'},
 {id:'volaille', name:'Volaille et viande blanche', kw:'poulet,volaille,dinde,chapon,pintade,veau,porc,filet mignon,roti de porc,lapin,blanquette,escalope,poule,coquelet,supreme', col:{rouge:.9,blanc:.9,rose:.5}, body:[2,4], tan:[1,3], sweet:[1,2], plus:'pinot noir,chardonnay,bourgogne,beaujolais,gamay,meursault,jura,savagnin,chenin,vouvray,saumur',
  styles:'Rouges légers (Pinot noir, Gamay) ou blancs ronds (Chardonnay de Bourgogne, Chenin).', why:'Une chair délicate se marie avec un vin peu tannique ; la crème appelle plutôt un blanc.', ex:'Poulet rôti, blanquette de veau, filet mignon'},
 {id:'apero', name:'Apéritif et charcuterie', kw:'apero,aperitif,charcuterie,saucisson,jambon,terrine,pate,rillettes,tapas,planche,chips,olives,gougeres,amuse', col:{rouge:.8,rose:1,bulles:1,blanc:.8}, body:[1,3], tan:[1,2], sweet:[1,2], plus:'gamay,beaujolais,champagne,cremant,provence,rose,muscadet,sancerre,cava,prosecco',
  styles:'Bulles, rosés secs, rouges légers et frais (Beaujolais).', why:'Le sel et le gras demandent de la fraîcheur et de l’effervescence.', ex:'Saucisson, terrine, gougères'},
 {id:'poisson', name:'Poisson délicat', kw:'poisson,sole,bar,loup,cabillaud,dorade,daurade,merlu,colin,turbot,saint-pierre,truite,lieu,eglefin,carpaccio de,ceviche,poisson grille,papillote', col:{blanc:1,bulles:.7,rose:.4}, body:[1,3], tan:[1,1], sweet:[1,1], acid:4, plus:'chablis,muscadet,sancerre,pouilly-fume,riesling,albarino,picpoul,entre-deux-mers,sauvignon,vermentino,assyrtiko',
  styles:'Blancs secs et vifs : Chablis, Sancerre, Muscadet, Albariño.', why:'L’acidité souligne la finesse du poisson comme un filet de citron.', ex:'Bar grillé, sole meunière, ceviche'},
 {id:'poissongras', name:'Poisson en sauce ou gras', kw:'saumon,thon,lotte,beurre blanc,sauce au beurre,poisson en sauce,poisson a la creme,fletan,espadon,maquereau,sardine,bouillabaisse,brandade,risotto aux fruits de mer', col:{blanc:1,rose:.6,rouge:.35}, body:[3,4], tan:[1,2], sweet:[1,2], plus:'chardonnay,meursault,pessac,graves,chenin,savennieres,viognier,roussanne,cotes du rhone blanc,pinot noir,bandol',
  styles:'Blancs amples (Meursault, Savennières, Rhône blanc) ; un Pinot noir léger avec le saumon ou le thon.', why:'Une sauce riche demande un vin qui a de la matière sans écraser le poisson.', ex:'Saumon, lotte au beurre blanc, bouillabaisse'},
 {id:'mer', name:'Fruits de mer et coquillages', kw:'huitre,huitres,moule,moules,crevette,langoustine,homard,saint-jacques,coquille,fruits de mer,crabe,tourteau,bulot,palourde,oursin,calamar,poulpe,seiche,sushi,sashimi', col:{blanc:1,bulles:.9}, body:[1,3], tan:[1,1], sweet:[1,1], acid:4, plus:'muscadet,chablis,picpoul,champagne,sancerre,riesling,albarino,entre-deux-mers,cremant',
  styles:'Blancs très secs et iodés (Muscadet, Chablis, Picpoul) ou Champagne brut.', why:'La salinité des coquillages aime les vins tendus et minéraux.', ex:'Huîtres, plateau de fruits de mer, Saint-Jacques'},
 {id:'dure', name:'Fromages à pâte dure', kw:'comte,beaufort,gruyere,parmesan,mimolette,cantal,abondance,emmental,salers,tomme,manchego,ossau-iraty,pecorino', col:{blanc:1,rouge:.6}, body:[2,4], tan:[1,3], sweet:[1,2], plus:'jura,savagnin,vin jaune,chardonnay,arbois,cotes du jura,bourgogne,pinot noir,chateauneuf',
  styles:'Blancs du Jura (Savagnin, vin jaune), Chardonnay ; un rouge souple si tu préfères.', why:'Les notes de noix des fromages affinés répondent aux blancs oxydatifs du Jura.', ex:'Comté 24 mois, beaufort, parmesan'},
 {id:'croute', name:'Fromages à croûte fleurie ou lavée', kw:'camembert,brie,coulommiers,chaource,munster,epoisses,maroilles,livarot,pont-l eveque,reblochon,mont d or,langres,vacherin', col:{blanc:1,bulles:.8,rouge:.5}, body:[2,4], tan:[1,2], sweet:[1,3], plus:'gewurztraminer,alsace,champagne,chablis,bourgogne,cidre,pinot gris,marc',
  styles:'Blancs aromatiques (Gewurztraminer avec le munster), Champagne, Bourgogne blanc.', why:'Les fromages puissants durcissent les tanins : mieux vaut un blanc riche ou des bulles.', ex:'Munster, époisses, brie'},
 {id:'bleu', name:'Fromages bleus', kw:'roquefort,bleu,fourme,gorgonzola,stilton,bleu d auvergne', col:{blanc:1,rouge:.5}, body:[3,5], tan:[1,2], sweet:[3,5], plus:'sauternes,barsac,jurancon,monbazillac,banyuls,maury,porto,coteaux du layon,tokaj',
  styles:'Liquoreux (Sauternes, Jurançon, Coteaux du Layon) ou vins doux naturels.', why:'Le sucre répond au sel du bleu : c’est l’accord sucré-salé classique.', ex:'Roquefort, fourme d’Ambert'},
 {id:'chevre', name:'Fromage de chèvre', kw:'chevre,crottin,sainte-maure,valencay,selles-sur-cher,picodon,pelardon,rocamadour,feta', col:{blanc:1,rose:.4}, body:[1,3], tan:[1,1], sweet:[1,1], acid:4, plus:'sancerre,sauvignon,pouilly-fume,menetou,quincy,reuilly,touraine,chenin',
  styles:'Sauvignon de Loire : Sancerre, Pouilly-Fumé, Menetou-Salon.', why:'Accord de terroir : l’acidité du sauvignon et celle du chèvre se répondent.', ex:'Crottin de Chavignol, sainte-maure'},
 {id:'epice', name:'Cuisine épicée ou asiatique', kw:'curry,thai,epice,epicee,piment,pimente,indien,asiatique,wok,nem,pad thai,tikka,massala,gingembre,szechuan,coreen,vietnamien,chinois,mexicain,tacos', col:{blanc:1,rose:.7,rouge:.3}, body:[2,4], tan:[1,1], sweet:[1,3], plus:'gewurztraminer,riesling,pinot gris,alsace,viognier,muscat,gruner,rose',
  styles:'Blancs aromatiques, au besoin avec une pointe de sucre : Gewurztraminer, Riesling, Pinot gris.', why:'Le piment exacerbe l’alcool et les tanins ; la fraîcheur et le fruit l’apaisent.', ex:'Curry thaï, poulet tikka, nems'},
 {id:'champi', name:'Champignons, truffe, légumes rôtis', kw:'champignon,cepes,cepe,morille,girolle,truffe,risotto,polenta,lentilles,betterave,legumes rotis,aubergine,potimarron,courge,veloute de', col:{rouge:1,blanc:.7}, body:[2,4], tan:[1,3], sweet:[1,1], plus:'pinot noir,bourgogne,nebbiolo,barolo,jura,chardonnay,savagnin,pomerol,merlot',
  styles:'Pinot noir de Bourgogne, Nebbiolo, ou un Chardonnay élevé sous bois.', why:'Les arômes de sous-bois d’un vin un peu évolué font écho aux champignons.', ex:'Risotto aux cèpes, œufs brouillés à la truffe'},
 {id:'tomate', name:'Pâtes, pizza, cuisine italienne', kw:'pates,pasta,spaghetti,pizza,bolognaise,tomate,lasagne,carbonara,pesto,arrabbiata,penne,gnocchi,ratatouille,parmigiana', col:{rouge:1,rose:.7,blanc:.5}, body:[2,4], tan:[2,3], sweet:[1,1], acid:4, plus:'sangiovese,chianti,barbera,montepulciano,nero d avola,primitivo,italie,valpolicella,dolcetto',
  styles:'Rouges italiens vifs : Chianti, Barbera, Montepulciano.', why:'L’acidité de la tomate écrase les vins mous : il faut un vin au moins aussi frais.', ex:'Pizza, spaghetti bolognaise, lasagnes'},
 {id:'legumes', name:'Salades et plats végétariens', kw:'salade,legumes,quiche,tarte salee,tian,gratin de legumes,vegetarien,houmous,falafel,asperge,artichaut,courgette,poireau,soupe', col:{blanc:1,rose:.9,rouge:.4}, body:[1,3], tan:[1,2], sweet:[1,1], acid:3, plus:'sauvignon,provence,rose,gruner,albarino,muscadet,chenin,riesling,vermentino',
  styles:'Blancs secs aromatiques et rosés de Provence.', why:'Des plats verts et frais demandent un vin léger, peu boisé.', ex:'Quiche aux légumes, salade niçoise, tian'},
 {id:'savoyard', name:'Fondue, raclette, tartiflette', kw:'fondue,raclette,tartiflette,croziflette,berthoud,montagne', col:{blanc:1,rouge:.5}, body:[1,3], tan:[1,2], sweet:[1,1], acid:4, plus:'savoie,jacquere,altesse,roussette,chignin,apremont,mondeuse,chasselas,suisse',
  styles:'Blancs de Savoie (Jacquère, Altesse) ou Chasselas suisse.', why:'Accord de terroir : la vivacité alpine coupe le gras du fromage fondu.', ex:'Fondue savoyarde, raclette'},
 {id:'foiegras', name:'Foie gras', kw:'foie gras', col:{blanc:1,bulles:.6,rouge:.3}, body:[3,5], tan:[1,1], sweet:[2,5], plus:'sauternes,barsac,jurancon,monbazillac,loupiac,gewurztraminer,vendanges tardives,coteaux du layon,champagne',
  styles:'Liquoreux (Sauternes, Jurançon) ou, plus moderne, un blanc sec riche ou un Champagne.', why:'Le sucre et l’acidité d’un liquoreux équilibrent le gras fondant.', ex:'Foie gras mi-cuit, poêlé'},
 {id:'fruits', name:'Desserts aux fruits et pâtisseries', kw:'dessert,tarte aux,tarte tatin,fruits rouges,fraise,framboise,poire,pomme,peche,abricot,clafoutis,creme brulee,mille-feuille,gateau,patisserie,macaron,sorbet,crumble,panna cotta,ile flottante,galette', col:{blanc:1,bulles:.9,rose:.5}, body:[2,4], tan:[1,1], sweet:[3,5], plus:'sauternes,coteaux du layon,vouvray,muscat,demi-sec,moscato,asti,jurancon,tokaj,cremant,champagne',
  styles:'Liquoreux, moelleux de Loire, Muscat ou bulles demi-sec.', why:'Le vin doit être au moins aussi sucré que le dessert, sinon il paraît aigre.', ex:'Tarte tatin, crème brûlée, fraises'},
 {id:'choco', name:'Chocolat et café', kw:'chocolat,fondant,moelleux au chocolat,brownie,tiramisu,mousse au chocolat,cafe,praline,forêt noire,foret noire', col:{rouge:.9,spirit:1}, body:[4,5], tan:[1,3], sweet:[3,5], plus:'banyuls,maury,porto,rivesaltes,pedro ximenez,rhum,cognac,armagnac,whisky',
  styles:'Vins doux naturels (Banyuls, Maury, Porto), ou un rhum ambré ou un cognac.', why:'Le chocolat est intense et sucré : il lui faut un vin muté ou un spiritueux.', ex:'Fondant au chocolat, tiramisu'},
 {id:'digestif', name:'Digestif et cigare', kw:'digestif,cigare,fin de repas,apres le cafe', col:{spirit:1}, body:[4,5], tan:[1,5], sweet:[1,5], plus:'cognac,armagnac,calvados,whisky,rhum',
  styles:'Cognac, Armagnac, Calvados, whisky ou rhum vieux.', why:'Un spiritueux âgé prolonge la fin du repas.', ex:'Après le café'}
];
C.forEach(c=>{ c.kws = c.kw.split(',').map(N).filter(Boolean); c.pl = c.plus.split(',').map(N).filter(Boolean); });

/* familles reconnues dans un texte libre */
function detect(text){
  const t = ' '+N(text)+' ';
  return C.filter(c=>c.kws.some(k=>t.includes(k.length<5 ? ' '+k : k)));
}
const dist = (v,[lo,hi]) => v<lo ? lo-v : v>hi ? v-hi : 0;
/* compatibilité d'un vin avec une famille, de 0 à 100 */
function score(w, c){
  const f = feat(w);
  let s = (c.col[f.col] || 0) * .8;
  if(!s) return 0;
  if(!f.known) s -= .12;
  if(f.col==='spirit' && !c.col.spirit) return 0;
  s -= .14*dist(f.body, c.body) + .16*dist(f.tan, c.tan) + .2*dist(f.sweet, c.sweet);
  if(c.acid && f.acid < c.acid) s -= .1*(c.acid-f.acid);
  if(c.pl.some(k=>f.txt.includes(k))) s += .2;
  return Math.max(0, Math.min(100, Math.round(s*100)));
}
/* familles de plats qui vont le mieux à un vin */
function forWine(w){ return C.map(c=>({c, s:score(w,c)})).filter(x=>x.s>=55).sort((a,b)=>b.s-a.s); }
return {CATS:C, detect, score, forWine, feat, norm:N};
})();
