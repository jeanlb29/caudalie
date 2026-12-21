/* Caudalie — référentiel livré avec l'app (couleurs, roue des arômes, listes pour l'autocomplétion) */
window.REF = (function(){
const COL = {rouge:'#E0566B', blanc:'#E3C35A', rose:'#F29AAB', bulles:'#E3C35A', spirit:'#D9923B'};
const COLNAME = {rouge:'Rouge', blanc:'Blanc', rose:'Rosé', bulles:'Effervescent', spirit:'Spiritueux'};

/* Types proposés à la saisie : [libellé, kind, color, catégorie de spiritueux] */
const TYPES = [
  ['Rouge','vin','rouge'],['Blanc','vin','blanc'],['Rosé','vin','rose'],['Effervescent','vin','bulles'],
  ['Whisky','spirit','spirit','whisky'],['Rhum','spirit','spirit','rhum'],['Cognac','spirit','spirit','cognac'],
  ['Armagnac','spirit','spirit','armagnac'],['Calvados','spirit','spirit','calvados'],['Gin','spirit','spirit','gin'],
  ['Autre spiritueux','spirit','spirit','autre']
];

const WHEEL = [
 {f:'Fruité', c:'#E0566B', subs:[['Fruits rouges',['Fraise','Framboise','Cerise','Groseille']],['Fruits noirs',['Mûre','Cassis','Myrtille','Cerise noire','Prune']],['Fruits blancs',['Pomme','Poire','Pêche','Abricot','Coing']],['Agrumes',['Citron','Pamplemousse','Orange']],['Exotiques',['Ananas','Mangue','Fruit de la passion','Litchi']],['Fruits secs',['Amande','Noisette','Noix','Figue sèche','Raisin sec']]]},
 {f:'Floral', c:'#F29AAB', subs:[['Fleurs',['Violette','Rose','Fleurs blanches','Aubépine','Tilleul','Acacia','Fleur d’oranger']]]},
 {f:'Végétal', c:'#7FB685', subs:[['Herbacé',['Herbe coupée','Poivron','Buis','Menthe']],['Garrigue',['Thym','Romarin','Laurier','Olive']]]},
 {f:'Épicé', c:'#D9923B', subs:[['Épices',['Poivre','Réglisse','Cannelle','Clou de girofle','Muscade']]]},
 {f:'Boisé', c:'#B08A6A', subs:[['Fût',['Vanille','Cèdre','Toast','Noix de coco']],['Torréfié',['Café','Cacao','Tabac','Caramel']],['Fumé',['Tourbe','Fumée','Goudron']]]},
 {f:'Minéral', c:'#8FA3B8', subs:[['Minéral',['Craie','Silex','Graphite','Iode','Pierre mouillée','Pétrole']]]},
 {f:'Animal', c:'#8C6B5D', subs:[['Animal',['Cuir','Gibier','Lard fumé']],['Sous-bois',['Champignon','Sous-bois','Truffe']]]},
 {f:'Pâtissier', c:'#C9A46A', subs:[['Pâtisserie',['Brioche','Beurre','Miel','Pain grillé']]]},
];

const ROBE = {
  rouge:[['Pourpre','#5E0E2A'],['Rubis','#8E1B2F'],['Grenat','#7A2430'],['Tuilé','#8A4A2E']],
  blanc:[['Vert pâle','#E6E7B0'],['Citron','#EBD96A'],['Doré','#D9A93A'],['Ambré','#B87828']],
  bulles:[['Vert pâle','#E6E7B0'],['Citron','#EBD96A'],['Doré','#D9A93A'],['Ambré','#B87828']],
  rose:[['Pivoine','#E25F86'],['Framboise','#E7798F'],['Saumon','#F0A08A'],['Pelure d’oignon','#D9896A']],
  spirit:[['Paille','#E8C66A'],['Or','#D4A23A'],['Ambre','#B8732A'],['Acajou','#7A3A1A']],
};
const MOUTH = [['sucre','Sucre',['Sec','Demi-sec','Tendre','Moelleux','Liquoreux']],['acidite','Acidité',['Plate','Souple','Fraîche','Vive','Mordante']],['tanins','Tanins',['Absents','Légers','Présents','Fermes','Astringents']],['alcool','Alcool',['Léger','Modéré','Équilibré','Chaleureux','Brûlant']],['corps','Corps',['Léger','Fluide','Moyen','Ample','Puissant']],['longueur','Longueur',['Courte (2 s)','Moyenne (4 s)','Longue (7 s)','Très longue (10 s)','Interminable']]];
/* ---------- Roues d'arômes des spiritueux ---------- */
const WHEEL_WHISKY = [
 {f:'Céréales', c:'#C9A46A', subs:[['Malt et grain',['Malt','Céréales','Biscuit','Pain grillé','Porridge']]]},
 {f:'Fruité', c:'#E0566B', subs:[['Fruits frais',['Pomme','Poire','Agrumes','Pêche','Banane']],['Fruits secs',['Raisin sec','Figue','Datte','Amande','Noisette']]]},
 {f:'Floral', c:'#F29AAB', subs:[['Fleurs et herbes',['Bruyère','Fleurs blanches','Herbe coupée','Foin']]]},
 {f:'Fût', c:'#B08A6A', subs:[['Chêne',['Vanille','Chêne','Noix de coco','Cèdre']],['Vin du fût',['Sherry','Porto','Vin rouge']]]},
 {f:'Sucré', c:'#E3C35A', subs:[['Gourmand',['Miel','Caramel','Toffee','Chocolat','Sirop d’érable']]]},
 {f:'Épicé', c:'#D9923B', subs:[['Épices',['Poivre','Cannelle','Gingembre','Clou de girofle','Muscade']]]},
 {f:'Tourbé', c:'#7A8590', subs:[['Fumée et tourbe',['Tourbe','Feu de bois','Fumée','Iode','Goudron','Embruns']]]},
];
const WHEEL_RHUM = [
 {f:'Canne', c:'#7FB685', subs:[['Canne à sucre',['Canne fraîche','Vesou','Herbacé','Olive verte']],['Mélasse',['Mélasse','Sucre roux','Réglisse']]]},
 {f:'Fruité', c:'#E0566B', subs:[['Fruits exotiques',['Banane','Ananas','Mangue','Fruit de la passion','Coco']],['Fruits mûrs',['Prune','Raisin sec','Agrumes confits','Figue']]]},
 {f:'Fût', c:'#B08A6A', subs:[['Bois',['Vanille','Chêne','Cèdre','Tabac']]]},
 {f:'Sucré', c:'#E3C35A', subs:[['Gourmand',['Caramel','Miel','Cacao','Café','Toffee']]]},
 {f:'Épicé', c:'#D9923B', subs:[['Épices',['Cannelle','Poivre','Muscade','Clou de girofle','Gingembre']]]},
 {f:'Fermentaire', c:'#8C6B5D', subs:[['Esters',['Colle','Vernis','Fruit trop mûr','Cuir']]]},
];
const WHEEL_BRANDY = [
 {f:'Fruité', c:'#E0566B', subs:[['Fruits frais',['Raisin','Poire','Pomme','Pêche','Abricot']],['Fruits confits',['Pruneau','Orange confite','Figue','Coing']]]},
 {f:'Floral', c:'#F29AAB', subs:[['Fleurs',['Vigne en fleur','Tilleul','Iris','Rose']]]},
 {f:'Fût', c:'#B08A6A', subs:[['Chêne',['Vanille','Chêne','Cèdre','Boîte à cigare']]]},
 {f:'Gourmand', c:'#E3C35A', subs:[['Pâtissier',['Caramel','Miel','Noix','Chocolat','Pain d’épices']]]},
 {f:'Épicé', c:'#D9923B', subs:[['Épices',['Poivre','Cannelle','Muscade','Clou de girofle','Réglisse']]]},
 {f:'Rancio', c:'#8C6B5D', subs:[['Évolution',['Rancio','Champignon','Cuir','Sous-bois','Noix rance']]]},
];
const WHEEL_GIN = [
 {f:'Genièvre', c:'#7FB685', subs:[['Résineux',['Genièvre','Pin','Résine']]]},
 {f:'Agrumes', c:'#E3C35A', subs:[['Agrumes',['Citron','Orange','Pamplemousse','Yuzu','Bergamote']]]},
 {f:'Floral', c:'#F29AAB', subs:[['Fleurs',['Rose','Lavande','Violette','Sureau','Hibiscus']]]},
 {f:'Herbes', c:'#8FB8A0', subs:[['Herbes',['Coriandre','Basilic','Romarin','Thym','Menthe']]]},
 {f:'Épices', c:'#D9923B', subs:[['Épices',['Poivre','Cardamome','Cannelle','Gingembre','Cubèbe']]]},
 {f:'Racines', c:'#B08A6A', subs:[['Racines',['Angélique','Iris','Réglisse','Racine']]]},
];

/* ---------- Critères de dégustation selon la boisson ----------
   robe : teintes ; robeOpts : [libellé, clé, valeurs, défaut] ; mouth : [clé, libellé, 5 crans, défaut] ; served : façon de déguster */
const R5 = (k,l,w,d=3) => [k,l,w,d];
const PROFILES = {
  rouge:{label:'Vin rouge', robe:ROBE.rouge, wheel:WHEEL,
    robeOpts:[['Intensité','intens',['Pâle','Moyenne','Profonde'],'Moyenne'],['Limpidité','limp',['Limpide','Voilée','Trouble'],'Limpide'],['Larmes','larmes',['Discrètes','Moyennes','Épaisses'],'Moyennes']],
    mouth:[R5('acidite','Acidité',['Plate','Souple','Fraîche','Vive','Mordante']),R5('tanins','Tanins',['Absents','Soyeux','Présents','Fermes','Astringents']),R5('alcool','Alcool',['Léger','Modéré','Équilibré','Chaleureux','Brûlant']),R5('corps','Corps',['Léger','Fluide','Moyen','Ample','Puissant']),R5('boise','Boisé',['Aucun','Discret','Présent','Marqué','Dominant'],2),R5('longueur','Longueur',['Courte (2 s)','Moyenne (4 s)','Longue (7 s)','Très longue (10 s)','Interminable'])]},
  blanc:{label:'Vin blanc', robe:ROBE.blanc, wheel:WHEEL,
    robeOpts:[['Intensité','intens',['Pâle','Moyenne','Profonde'],'Pâle'],['Limpidité','limp',['Limpide','Voilée','Trouble'],'Limpide'],['Larmes','larmes',['Discrètes','Moyennes','Épaisses'],'Discrètes']],
    mouth:[R5('sucre','Sucre',['Sec','Demi-sec','Tendre','Moelleux','Liquoreux'],1),R5('acidite','Acidité',['Plate','Souple','Fraîche','Vive','Tranchante']),R5('corps','Corps',['Léger','Fluide','Moyen','Ample','Gras']),R5('mineral','Minéralité',['Absente','Discrète','Présente','Marquée','Saline']),R5('boise','Boisé',['Aucun','Discret','Présent','Marqué','Dominant'],1),R5('longueur','Longueur',['Courte (2 s)','Moyenne (4 s)','Longue (7 s)','Très longue (10 s)','Interminable'])]},
  rose:{label:'Vin rosé', robe:ROBE.rose, wheel:WHEEL,
    robeOpts:[['Intensité','intens',['Pâle','Moyenne','Soutenue'],'Pâle'],['Limpidité','limp',['Limpide','Voilée','Trouble'],'Limpide']],
    mouth:[R5('sucre','Sucre',['Sec','Demi-sec','Tendre','Moelleux','Liquoreux'],1),R5('acidite','Acidité',['Plate','Souple','Fraîche','Vive','Tranchante']),R5('fruit','Fruit',['Discret','Léger','Présent','Gourmand','Explosif']),R5('corps','Corps',['Léger','Fluide','Moyen','Vineux','Puissant']),R5('longueur','Longueur',['Courte (2 s)','Moyenne (4 s)','Longue (7 s)','Très longue (10 s)','Interminable'],2)]},
  bulles:{label:'Effervescent', robe:ROBE.bulles, wheel:WHEEL,
    robeOpts:[['Finesse des bulles','bulle',['Grosses','Moyennes','Fines'],'Fines'],['Cordon','cordon',['Fugace','Régulier','Persistant'],'Régulier'],['Mousse','mousse',['Légère','Abondante','Crémeuse'],'Légère']],
    mouth:[R5('dosage','Dosage perçu',['Brut nature','Extra brut','Brut','Demi-sec','Doux'],3),R5('acidite','Fraîcheur',['Plate','Souple','Fraîche','Vive','Tranchante']),R5('effer','Effervescence en bouche',['Agressive','Vive','Équilibrée','Crémeuse','Fondue']),R5('corps','Corps',['Aérien','Léger','Moyen','Vineux','Puissant']),R5('autolyse','Notes de levures',['Absentes','Discrètes','Présentes','Marquées','Dominantes'],2),R5('longueur','Longueur',['Courte (2 s)','Moyenne (4 s)','Longue (7 s)','Très longue (10 s)','Interminable'])]},
  whisky:{label:'Whisky', robe:ROBE.spirit, wheel:WHEEL_WHISKY, served:true,
    robeOpts:[['Intensité','intens',['Pâle','Moyenne','Profonde'],'Moyenne'],['Jambes','larmes',['Rapides','Moyennes','Lentes et épaisses'],'Moyennes']],
    mouth:[R5('chaleur','Chaleur de l’alcool',['Douce','Légère','Présente','Chaude','Brûlante']),R5('texture','Texture',['Fine','Légère','Ronde','Huileuse','Épaisse']),R5('douceur','Douceur',['Sèche','Peu sucrée','Équilibrée','Sucrée','Très sucrée']),R5('tourbe','Tourbe et fumée',['Aucune','Légère','Moyenne','Marquée','Intense'],1),R5('boise','Fût',['Discret','Léger','Présent','Marqué','Dominant']),R5('epices','Épices',['Absentes','Légères','Présentes','Marquées','Piquantes'],2),R5('longueur','Finale',['Courte','Moyenne','Longue','Très longue','Interminable'])]},
  rhum:{label:'Rhum', robe:ROBE.spirit, wheel:WHEEL_RHUM, served:true,
    robeOpts:[['Intensité','intens',['Blanc cristallin','Paille','Ambré','Profonde'],'Ambré'],['Jambes','larmes',['Rapides','Moyennes','Lentes et épaisses'],'Moyennes']],
    mouth:[R5('chaleur','Chaleur de l’alcool',['Douce','Légère','Présente','Chaude','Brûlante']),R5('douceur','Douceur',['Sèche','Peu sucrée','Équilibrée','Sucrée','Sirupeuse']),R5('texture','Texture',['Fine','Légère','Ronde','Huileuse','Épaisse']),R5('canne','Canne et végétal',['Absent','Discret','Présent','Marqué','Intense'],2),R5('fruit','Fruité',['Discret','Léger','Présent','Gourmand','Explosif']),R5('boise','Boisé',['Aucun','Discret','Présent','Marqué','Dominant']),R5('longueur','Finale',['Courte','Moyenne','Longue','Très longue','Interminable'])]},
  brandy:{label:'Eau-de-vie de vin ou de fruit', robe:ROBE.spirit, wheel:WHEEL_BRANDY, served:true,
    robeOpts:[['Intensité','intens',['Or pâle','Ambre','Acajou profond'],'Ambre'],['Jambes','larmes',['Rapides','Moyennes','Lentes et épaisses'],'Moyennes']],
    mouth:[R5('chaleur','Chaleur de l’alcool',['Douce','Légère','Présente','Chaude','Brûlante']),R5('rondeur','Rondeur',['Vive','Nerveuse','Équilibrée','Ronde','Onctueuse']),R5('fruit','Fruit',['Discret','Léger','Présent','Riche','Confit']),R5('boise','Boisé',['Discret','Léger','Présent','Marqué','Dominant']),R5('rancio','Rancio',['Absent','Naissant','Présent','Marqué','Profond'],2),R5('longueur','Finale',['Courte','Moyenne','Longue','Très longue','Interminable'])]},
  gin:{label:'Gin', robe:[['Cristallin','#E9ECEF'],['Teinté','#E8D9A6'],['Rosé','#F2B5C0'],['Ambré','#C99A4A']], wheel:WHEEL_GIN, served:true, servedVals:['Pur','Gin tonic','En cocktail','Sur glace'],
    robeOpts:[['Limpidité','limp',['Limpide','Trouble (louche)'],'Limpide']],
    mouth:[R5('genievre','Genièvre',['Discret','Léger','Présent','Marqué','Dominant']),R5('agrumes','Agrumes',['Absents','Discrets','Présents','Marqués','Dominants']),R5('floral','Floral et herbes',['Absent','Discret','Présent','Marqué','Dominant'],2),R5('epices','Épices',['Absentes','Légères','Présentes','Marquées','Piquantes']),R5('douceur','Douceur',['Sèche','Peu sucrée','Équilibrée','Sucrée','Liqueur'],2),R5('chaleur','Chaleur de l’alcool',['Douce','Légère','Présente','Chaude','Brûlante']),R5('longueur','Finale',['Courte','Moyenne','Longue','Très longue','Interminable'])]},
  spirit:{label:'Spiritueux', robe:ROBE.spirit, wheel:WHEEL_WHISKY, served:true,
    robeOpts:[['Intensité','intens',['Incolore','Pâle','Moyenne','Profonde'],'Moyenne']],
    mouth:[R5('chaleur','Chaleur de l’alcool',['Douce','Légère','Présente','Chaude','Brûlante']),R5('douceur','Douceur',['Sèche','Peu sucrée','Équilibrée','Sucrée','Très sucrée']),R5('texture','Texture',['Fine','Légère','Ronde','Huileuse','Épaisse']),R5('arome','Intensité aromatique',['Discrète','Légère','Moyenne','Expressive','Explosive']),R5('longueur','Finale',['Courte','Moyenne','Longue','Très longue','Interminable'])]},
};
const SERVED = ['Pur','Quelques gouttes d’eau','Sur glace'];
/* profil de dégustation d'un vin ou d'un spiritueux */
function profileKey(w){
  if(!w) return 'rouge';
  if(w.kind==='spirit'){
    const c = String(w.category||'').toLowerCase();
    if(/whisk|bourbon|scotch/.test(c)) return 'whisky';
    if(/rhum|rum/.test(c)) return 'rhum';
    if(/cognac|armagnac|calvados|brandy|eau-de-vie|pisco|grappa|marc/.test(c)) return 'brandy';
    if(/gin/.test(c)) return 'gin';
    return 'spirit';
  }
  return PROFILES[w.color] ? w.color : 'rouge';
}
const OCCASIONS = ['Repas de famille','Entre amis','Restaurant','Apéritif','Salon','Visite de domaine','Caviste'];

const APPS = `Alsace,Alsace grand cru,Crémant d’Alsace,Champagne,Coteaux champenois,Chablis,Chablis 1er cru,Chablis grand cru,Petit Chablis,Bourgogne,Bourgogne Aligoté,Bourgogne Hautes-Côtes de Nuits,Bourgogne Hautes-Côtes de Beaune,Crémant de Bourgogne,Marsannay,Fixin,Gevrey-Chambertin,Morey-Saint-Denis,Chambolle-Musigny,Vougeot,Clos de Vougeot,Vosne-Romanée,Nuits-Saint-Georges,Côte de Nuits-Villages,Aloxe-Corton,Corton,Corton-Charlemagne,Savigny-lès-Beaune,Beaune,Pommard,Volnay,Monthélie,Auxey-Duresses,Saint-Romain,Meursault,Puligny-Montrachet,Chassagne-Montrachet,Saint-Aubin,Santenay,Maranges,Côte de Beaune-Villages,Rully,Mercurey,Givry,Montagny,Mâcon,Mâcon-Villages,Viré-Clessé,Saint-Véran,Pouilly-Fuissé,Pouilly-Vinzelles,Beaujolais,Beaujolais-Villages,Brouilly,Côte de Brouilly,Chénas,Chiroubles,Fleurie,Juliénas,Morgon,Moulin-à-Vent,Régnié,Saint-Amour,Côte-Rôtie,Condrieu,Château-Grillet,Saint-Joseph,Crozes-Hermitage,Hermitage,Cornas,Saint-Péray,Côtes du Rhône,Côtes du Rhône Villages,Vinsobres,Rasteau,Cairanne,Gigondas,Vacqueyras,Beaumes-de-Venise,Muscat de Beaumes-de-Venise,Châteauneuf-du-Pape,Lirac,Tavel,Ventoux,Luberon,Costières de Nîmes,Grignan-les-Adhémar,Muscadet Sèvre et Maine,Anjou,Savennières,Coteaux du Layon,Bonnezeaux,Quarts de Chaume,Saumur,Saumur-Champigny,Crémant de Loire,Chinon,Bourgueil,Saint-Nicolas-de-Bourgueil,Vouvray,Montlouis-sur-Loire,Touraine,Cheverny,Sancerre,Pouilly-Fumé,Menetou-Salon,Quincy,Reuilly,Bordeaux,Bordeaux supérieur,Crémant de Bordeaux,Médoc,Haut-Médoc,Saint-Estèphe,Pauillac,Saint-Julien,Listrac-Médoc,Moulis,Margaux,Graves,Pessac-Léognan,Sauternes,Barsac,Entre-deux-Mers,Saint-Émilion,Saint-Émilion grand cru,Pomerol,Lalande-de-Pomerol,Fronsac,Canon-Fronsac,Côtes de Bourg,Blaye Côtes de Bordeaux,Castillon Côtes de Bordeaux,Bergerac,Monbazillac,Pécharmant,Cahors,Madiran,Pacherenc du Vic-Bilh,Jurançon,Irouléguy,Gaillac,Fronton,Côtes de Gascogne,Languedoc,Pic Saint-Loup,Faugères,Saint-Chinian,Minervois,Corbières,Fitou,Terrasses du Larzac,Limoux,Crémant de Limoux,Picpoul de Pinet,Collioure,Banyuls,Maury,Côtes du Roussillon,Côtes du Roussillon Villages,Muscat de Rivesaltes,Rivesaltes,Côtes de Provence,Coteaux d’Aix-en-Provence,Bandol,Cassis,Bellet,Palette,Les Baux-de-Provence,Corse,Patrimonio,Ajaccio,Arbois,Côtes du Jura,Château-Chalon,L’Étoile,Crémant du Jura,Savoie,Roussette de Savoie,Bugey,IGP Pays d’Oc,IGP Côtes de Gascogne,Vin de France,Barolo,Barbaresco,Langhe,Barbera d’Alba,Barbera d’Asti,Moscato d’Asti,Chianti,Chianti Classico,Brunello di Montalcino,Rosso di Montalcino,Vino Nobile di Montepulciano,Bolgheri,Amarone della Valpolicella,Valpolicella,Soave,Prosecco,Franciacorta,Etna,Rioja,Ribera del Duero,Priorat,Rías Baixas,Rueda,Toro,Cava,Jerez,Douro,Porto,Vinho Verde,Alentejo,Dão,Madère,Mosel,Rheingau,Pfalz,Wachau,Tokaj,Napa Valley,Sonoma,Willamette Valley,Mendoza,Maipo,Barossa Valley,McLaren Vale,Marlborough,Stellenbosch`.split(',');

const GRAPES = `Syrah,Grenache,Mourvèdre,Cinsault,Carignan,Pinot noir,Gamay,Cabernet sauvignon,Cabernet franc,Merlot,Malbec,Petit verdot,Tannat,Nebbiolo,Sangiovese,Barbera,Tempranillo,Touriga nacional,Zinfandel,Pinotage,Poulsard,Trousseau,Mondeuse,Pinot meunier,Chardonnay,Sauvignon blanc,Sémillon,Chenin blanc,Riesling,Gewurztraminer,Pinot gris,Pinot blanc,Muscat,Viognier,Marsanne,Roussanne,Clairette,Bourboulenc,Grenache blanc,Rolle (vermentino),Melon de Bourgogne,Aligoté,Savagnin,Jacquère,Altesse,Petit manseng,Gros manseng,Picpoul,Albariño,Verdejo,Grüner veltliner,Furmint,Glera,Garganega,Assyrtiko`.split(',');

const SPIRITS = ['whisky','rhum','cognac','armagnac','calvados','gin','vodka','tequila','mezcal','autre'];
return {COL, COLNAME, TYPES, WHEEL, ROBE, MOUTH, OCCASIONS, APPS, GRAPES, SPIRITS, PROFILES, SERVED, profileKey};
})();
