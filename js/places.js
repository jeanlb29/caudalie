/* Caudalie — référentiel des lieux (pays › région › sous-région › appellation › lieu-dit ou distillerie)
   et rattachement automatique d'un vin à ce référentiel. Coordonnées [longitude, latitude], approximatives
   (centre du village ou de la zone) : la carte est un repère, pas un cadastre. */
window.PLACES = (function(){
const G = {};
const N = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9]/g,'');
function add(id, name, lvl, ll, parent, o){
  o = o || {};
  const p = parent && G[parent];
  const n = G[id] = {id, name, lvl, ll, children:[], parent: parent||null, spirit: !!(o.spirit || (p && p.spirit)), alias: o.alias ? o.alias.split(',').map(s=>s.trim()).filter(Boolean) : []};
  if(o.poly) n.poly = o.poly; if(o.bb) n.bb = o.bb; if(o.info) n.info = o.info;
  if(p) p.children.push(id);
  return n;
}
const W = add('world','Monde','monde',[10,30],null,{bb:[-128,-50,158,70]});
const C = (id, name, ll, o) => add(id, name, 'pays', ll, 'world', o);
const R = (par, id, name, ll, o) => add(id, name, 'région', ll, par, o);
const S = (par, id, name, ll, o) => add(id, name, 'sous-région', ll, par, o);
/* liste « Nom lon lat = alias, alias » séparée par | ou retour à la ligne */
function list(par, lvl, txt){
  txt.split(/\n|\|/).map(s=>s.trim()).filter(Boolean).forEach(line=>{
    const m = line.match(/^(.*?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)(?:\s*=\s*(.*))?$/);
    if(!m) return;
    add(par+'/'+N(m[1]), m[1], lvl, [+m[2], +m[3]], par, {alias: m[4]||''});
  });
}
const A = (par, txt) => list(par, 'appellation', txt);
const L = (par, txt) => list(par, 'lieu', txt);
const D = (par, txt) => list(par, 'distillerie', txt);
const info = (id, cep, sol, style) => { if(G[id]) G[id].info = {cep, sol, style}; };

/* ================= FRANCE ================= */
C('fr','France',[2.4,46.6],{poly:'FRA',bb:[-5.2,41.3,9.7,51.2],alias:'vin de france,french'});
R('fr','champagne','Champagne',[4.0,49.05]);
A('champagne',`Montagne de Reims 4.05 49.15 | Côte des Blancs 4.0 48.95 = cramant,avize,le mesnil-sur-oger,oger | Vallée de la Marne 3.7 49.07 = ay,hautvillers | Côte des Bar 4.4 48.12 = aube | Coteaux champenois 4.03 49.04 | Rosé des Riceys 4.37 47.99`);
R('fr','alsace','Alsace',[7.35,48.2]);
A('alsace',`Alsace grand cru 7.3 48.15 | Crémant d’Alsace 7.4 48.25 = cremant dalsace`);
R('fr','bourgogne','Bourgogne',[4.6,47.2],{alias:'burgundy,bourgogne'});
A('bourgogne',`Bourgogne Aligoté 4.73 46.88 = aligote | Crémant de Bourgogne 4.8 47.05 | Coteaux bourguignons 4.7 46.6 | Bourgogne Hautes-Côtes de Nuits 4.88 47.17 | Bourgogne Hautes-Côtes de Beaune 4.74 47.03`);
S('bourgogne','chablisien','Chablisien',[3.8,47.8]);
A('chablisien',`Chablis 3.8 47.81 | Chablis 1er cru 3.79 47.82 = chablis premier cru | Chablis grand cru 3.8 47.83 | Petit Chablis 3.78 47.86 | Irancy 3.68 47.71 | Saint-Bris 3.65 47.74`);
L('chablisien/chablis1ercru',`Montée de Tonnerre 3.825 47.818 | Fourchaume 3.79 47.84 | Mont de Milieu 3.835 47.81 | Vaillons 3.765 47.81 | Montmains 3.775 47.8`);
L('chablisien/chablisgrandcru',`Les Clos 3.808 47.83 | Valmur 3.806 47.832 | Vaudésir 3.81 47.834 | Les Preuses 3.805 47.836 | Grenouilles 3.812 47.833 | Blanchot 3.814 47.829 | Bougros 3.802 47.836`);
S('bourgogne','cotenuits','Côte de Nuits',[4.95,47.2]);
A('cotenuits',`Marsannay 5.0 47.27 | Fixin 4.98 47.24 | Gevrey-Chambertin 4.965 47.228 | Morey-Saint-Denis 4.96 47.2 = clos de la roche,clos saint-denis,clos de tart | Chambolle-Musigny 4.955 47.185 = musigny,bonnes-mares | Vougeot 4.96 47.175 = clos de vougeot | Vosne-Romanée 4.955 47.16 = romanee-conti,la tache,richebourg,echezeaux | Nuits-Saint-Georges 4.95 47.137 | Côte de Nuits-Villages 4.97 47.215`);
L('cotenuits/gevreychambertin',`Lavaux Saint-Jacques 4.953 47.232 | Clos Saint-Jacques 4.949 47.236 | Les Cazetiers 4.947 47.239 | Combe aux Moines 4.944 47.234 | Chambertin 4.966 47.219 = chambertin clos de beze`);
S('bourgogne','cotebeaune','Côte de Beaune',[4.8,47.0]);
A('cotebeaune',`Pernand-Vergelesses 4.85 47.08 | Aloxe-Corton 4.86 47.065 | Corton 4.865 47.07 | Corton-Charlemagne 4.86 47.073 | Savigny-lès-Beaune 4.82 47.06 | Chorey-lès-Beaune 4.87 47.04 | Beaune 4.84 47.025 | Pommard 4.8 47.01 | Volnay 4.78 46.998 | Monthélie 4.765 46.99 | Auxey-Duresses 4.74 46.985 | Saint-Romain 4.73 46.995 | Meursault 4.77 46.977 | Puligny-Montrachet 4.75 46.946 = montrachet,batard-montrachet | Chassagne-Montrachet 4.73 46.935 | Saint-Aubin 4.72 46.95 | Santenay 4.69 46.91 | Maranges 4.66 46.91 | Côte de Beaune-Villages 4.78 46.99 | Ladoix 4.89 47.07`);
S('bourgogne','chalonnaise','Côte chalonnaise',[4.72,46.8]);
A('chalonnaise',`Bouzeron 4.73 46.89 | Rully 4.74 46.87 | Mercurey 4.72 46.84 | Givry 4.75 46.78 | Montagny 4.72 46.7`);
S('bourgogne','maconnais','Mâconnais',[4.8,46.38]);
A('maconnais',`Mâcon 4.83 46.31 = macon | Mâcon-Villages 4.8 46.4 | Viré-Clessé 4.85 46.43 | Saint-Véran 4.73 46.24 | Pouilly-Fuissé 4.75 46.28 | Pouilly-Vinzelles 4.77 46.27 | Pouilly-Loché 4.76 46.27`);
R('fr','beaujolais','Beaujolais',[4.65,46.1]);
A('beaujolais',`Beaujolais-Villages 4.64 46.1 | Brouilly 4.65 46.09 | Côte de Brouilly 4.67 46.1 | Chénas 4.71 46.21 | Chiroubles 4.66 46.18 | Fleurie 4.7 46.19 | Juliénas 4.71 46.24 | Morgon 4.68 46.15 | Moulin-à-Vent 4.73 46.2 | Régnié 4.64 46.14 | Saint-Amour 4.73 46.26`);
R('fr','jura','Jura',[5.65,46.75]);
A('jura',`Arbois 5.77 46.9 = arbois pupillin | Château-Chalon 5.63 46.75 | L’Étoile 5.53 46.71 = letoile | Côtes du Jura 5.58 46.68 | Crémant du Jura 5.62 46.8 | Macvin du Jura 5.7 46.82`);
R('fr','savoie','Savoie',[6.0,45.55]);
A('savoie',`Vin de Savoie 5.95 45.5 | Roussette de Savoie 5.85 45.75 | Chignin 6.0 45.52 = chignin-bergeron | Apremont 5.94 45.5 | Seyssel 5.84 45.96 | Crépy 6.37 46.27 | Bugey 5.6 45.85`);
R('fr','loire','Val de Loire',[0.7,47.3],{alias:'loire,vallee de la loire'});
S('loire','nantais','Pays nantais',[-1.4,47.15]);
A('nantais',`Muscadet -1.35 47.1 = muscadet sevre et maine,muscadet sevre-et-maine | Gros Plant -1.55 47.12`);
S('loire','anjou','Anjou-Saumur',[-0.4,47.3]);
A('anjou',`Anjou -0.55 47.3 | Savennières -0.65 47.38 = savennieres roche aux moines,coulee de serrant | Coteaux du Layon -0.6 47.27 | Quarts de Chaume -0.63 47.31 | Bonnezeaux -0.47 47.23 | Rosé d’Anjou -0.5 47.25 | Saumur -0.08 47.26 | Saumur-Champigny -0.03 47.24 | Crémant de Loire -0.3 47.3`);
S('loire','touraine','Touraine',[0.6,47.3]);
A('touraine',`Touraine 1.0 47.3 | Chinon 0.24 47.17 | Bourgueil 0.17 47.28 | Saint-Nicolas-de-Bourgueil 0.12 47.29 | Vouvray 0.8 47.41 | Montlouis-sur-Loire 0.83 47.39 = montlouis | Cheverny 1.46 47.5 | Jasnières 0.52 47.75`);
L('touraine/vouvray',`Le Mont 0.81 47.415 | Clos du Bourg 0.8 47.41 | Le Haut-Lieu 0.815 47.42`);
S('loire','centreloire','Centre-Loire',[2.6,47.3]);
A('centreloire',`Sancerre 2.84 47.33 | Pouilly-Fumé 2.95 47.29 = pouilly fume,blanc fume de pouilly | Menetou-Salon 2.48 47.23 | Quincy 2.15 47.13 | Reuilly 2.05 47.08 | Coteaux du Giennois 2.75 47.6`);
R('fr','rhone','Vallée du Rhône',[4.8,44.75],{alias:'rhone,cotes du rhone'});
A('rhone',`Côtes du Rhône 4.78 44.35 = cotes-du-rhone | Côtes du Rhône Villages 4.95 44.25 | Clairette de Die 5.37 44.75 = die | Costières de Nîmes 4.4 43.72 | Luberon 5.4 43.8 | Grignan-les-Adhémar 4.9 44.42 | Ventoux 5.15 44.05`);
S('rhone','rhonenord','Rhône nord',[4.82,45.2],{alias:'rhone septentrional,northern rhone'});
A('rhonenord',`Côte-Rôtie 4.78 45.48 | Condrieu 4.77 45.43 | Château-Grillet 4.765 45.42 | Saint-Joseph 4.82 45.07 | Hermitage 4.845 45.075 | Crozes-Hermitage 4.87 45.1 | Cornas 4.85 44.96 | Saint-Péray 4.84 44.94 | Collines rhodaniennes 4.9 45.3`);
L('rhonenord/coterotie',`Côte Brune 4.785 45.49 | Côte Blonde 4.775 45.478 | La Landonne 4.792 45.495 | La Mouline 4.78 45.482 | La Turque 4.788 45.487`);
L('rhonenord/saintjoseph',`Sainte-Épine 4.81 45.045 | Les Royes 4.835 45.085`);
L('rhonenord/hermitage',`Les Bessards 4.838 45.077 | Le Méal 4.848 45.074 | L’Hermite 4.843 45.08 | Les Greffieux 4.842 45.072`);
S('rhone','rhonesud','Rhône sud',[4.9,44.2],{alias:'rhone meridional,southern rhone'});
A('rhonesud',`Vinsobres 5.06 44.33 | Rasteau 5.0 44.23 | Cairanne 4.93 44.23 | Gigondas 5.0 44.165 | Vaqueyras 4.985 44.14 | Beaumes-de-Venise 5.03 44.12 = muscat de beaumes-de-venise | Châteauneuf-du-Pape 4.83 44.06 | Lirac 4.69 44.03 | Tavel 4.7 43.98 | Plan de Dieu 4.95 44.18 | Séguret 5.02 44.2 | Sablet 5.0 44.19 | Visan 4.95 44.31`);
L('rhonesud/chateauneufdupape',`La Crau 4.86 44.06 | Pignan 4.82 44.07 | Cabrières 4.81 44.09`);
R('fr','bordeaux','Bordeaux',[-0.55,44.9],{alias:'bordelais'});
A('bordeaux',`Bordeaux supérieur -0.35 44.82 | Crémant de Bordeaux -0.4 44.75`);
S('bordeaux','medoc','Médoc',[-0.8,45.15]);
A('medoc',`Médoc -0.95 45.35 = medoc | Haut-Médoc -0.75 45.1 | Saint-Estèphe -0.77 45.26 | Pauillac -0.75 45.2 | Saint-Julien -0.74 45.155 = saint-julien-beychevelle | Listrac-Médoc -0.79 45.07 | Moulis -0.77 45.06 = moulis-en-medoc | Margaux -0.67 45.04`);
L('medoc/pauillac',`Pouyalet -0.755 45.215 | Bages -0.76 45.19 | Saint-Lambert -0.745 45.18`);
S('bordeaux','libournais','Libournais',[-0.18,44.9],{alias:'rive droite'});
A('libournais',`Saint-Émilion -0.155 44.89 = saint-emilion grand cru | Pomerol -0.2 44.93 | Lalande-de-Pomerol -0.21 44.96 | Montagne-Saint-Émilion -0.13 44.93 | Lussac-Saint-Émilion -0.09 44.95 | Puisseguin-Saint-Émilion -0.07 44.92 | Fronsac -0.27 44.92 | Canon-Fronsac -0.28 44.91 | Castillon Côtes de Bordeaux -0.04 44.85 = castillon | Francs Côtes de Bordeaux 0.0 44.88`);
S('bordeaux','graves','Graves et Sauternais',[-0.45,44.65]);
A('graves',`Pessac-Léognan -0.62 44.75 | Graves -0.4 44.6 | Sauternes -0.34 44.53 | Barsac -0.32 44.6 | Cérons -0.33 44.63`);
S('bordeaux','entredeuxmers','Entre-deux-Mers',[-0.3,44.75]);
A('entredeuxmers',`Entre-deux-Mers -0.25 44.75 | Cadillac Côtes de Bordeaux -0.32 44.64 = cadillac,premieres cotes de bordeaux | Loupiac -0.3 44.62 | Sainte-Croix-du-Mont -0.28 44.6`);
S('bordeaux','blayebourg','Blaye et Bourg',[-0.6,45.1]);
A('blayebourg',`Blaye Côtes de Bordeaux -0.63 45.13 = blaye | Côtes de Bourg -0.55 45.04 = bourg`);
R('fr','sudouest','Sud-Ouest',[0.6,44.1],{alias:'sud ouest,south west'});
A('sudouest',`Cahors 1.44 44.45 | Madiran -0.05 43.55 | Pacherenc du Vic-Bilh -0.07 43.57 | Jurançon -0.4 43.27 | Irouléguy -1.3 43.18 | Gaillac 1.9 43.9 | Fronton 1.39 43.84 | Bergerac 0.48 44.85 | Monbazillac 0.49 44.8 | Pécharmant 0.53 44.87 | Marcillac 2.47 44.48 | Buzet 0.3 44.15 | Côtes de Gascogne 0.2 43.75 = gascogne | Saint-Mont -0.15 43.65 | Côtes de Duras 0.18 44.68 | Tursan -0.5 43.7`);
R('fr','languedoc','Languedoc',[3.3,43.5],{alias:'languedoc-roussillon'});
A('languedoc',`Pic Saint-Loup 3.8 43.78 | Terrasses du Larzac 3.45 43.7 | Grès de Montpellier 3.85 43.65 | Faugères 3.18 43.56 | Saint-Chinian 2.95 43.42 | Minervois 2.7 43.3 | Minervois-La Livinière 2.66 43.32 | Corbières 2.75 43.05 | Corbières-Boutenac 2.79 43.15 | Fitou 2.97 42.9 | Picpoul de Pinet 3.5 43.4 | La Clape 3.1 43.17 | Limoux 2.22 43.05 = blanquette de limoux,cremant de limoux | Cabardès 2.25 43.33 | Malepère 2.1 43.15 | Pays d’Oc 3.4 43.3 = igp pays doc,pays doc | Pézenas 3.42 43.46 | Clairette du Languedoc 3.4 43.6`);
R('fr','roussillon','Roussillon',[2.75,42.6]);
A('roussillon',`Côtes du Roussillon 2.8 42.6 | Côtes du Roussillon Villages 2.7 42.75 | Collioure 3.08 42.52 | Banyuls 3.12 42.48 | Maury 2.6 42.81 | Rivesaltes 2.87 42.77 = muscat de rivesaltes | Côtes Catalanes 2.6 42.7`);
R('fr','provence','Provence',[6.0,43.4]);
A('provence',`Bandol 5.75 43.16 | Côtes de Provence 6.25 43.35 | Cassis 5.54 43.22 | Palette 5.5 43.5 | Bellet 7.2 43.73 | Coteaux d’Aix-en-Provence 5.35 43.6 | Les Baux-de-Provence 4.8 43.75 | Coteaux Varois en Provence 6.05 43.45 = coteaux varois | Pierrevert 5.75 43.8`);
R('fr','corse','Corse',[9.0,42.1],{alias:'corsica'});
A('corse',`Patrimonio 9.36 42.7 | Ajaccio 8.75 41.95 | Vin de Corse 9.3 42.2 = corse | Figari 9.13 41.5 | Calvi 8.8 42.55 | Porto-Vecchio 9.27 41.6 | Sartène 8.97 41.62 | Muscat du Cap Corse 9.4 42.9`);
R('fr','cognac','Cognac',[-0.3,45.65],{spirit:true});
A('cognac',`Grande Champagne -0.2 45.6 = fine champagne | Petite Champagne -0.4 45.5 | Borderies -0.42 45.78 | Fins Bois 0.0 45.82 | Bons Bois -0.3 45.4 | Bois Ordinaires -1.0 45.9`);
D('cognac',`Hennessy -0.325 45.697 | Rémy Martin -0.335 45.69 | Martell -0.327 45.694 | Courvoisier -0.17 45.68 | Camus -0.33 45.7 | Frapin -0.27 45.6 | Delamain -0.18 45.68 | Hine -0.18 45.675 | Pierre Ferrand -0.13 45.53`);
R('fr','armagnac','Armagnac',[0.1,43.85],{spirit:true});
A('armagnac',`Bas-Armagnac -0.1 43.9 | Armagnac-Ténarèze 0.3 43.9 = tenareze | Haut-Armagnac 0.6 43.65`);
R('fr','calvados','Calvados',[0.0,49.1],{spirit:true,alias:'normandie,pays dauge'});
A('calvados',`Calvados Pays d’Auge 0.15 49.15 = pays dauge | Calvados Domfrontais -0.65 48.6 = domfrontais`);
C('mq','Martinique',[-61.0,14.64],{poly:'MTQ',bb:[-61.25,14.38,-60.8,14.9],spirit:true,alias:'rhum agricole martinique,aoc martinique'});
D('mq',`Saint-James -60.99 14.78 | Depaz -61.17 14.765 | Clément -60.92 14.6 = clement,habitation clement | Trois-Rivières -60.95 14.47 | Neisson -61.13 14.75 | J.M -61.17 14.83 = jm,rhum jm,habitation bellevue | HSE -61.02 14.66 = habitation saint-etienne,saint-etienne | La Favorite -61.03 14.63 | La Mauny -60.93 14.5 | Dillon -61.05 14.61`);
C('gp','Guadeloupe',[-61.55,16.2],{poly:'GLP',bb:[-61.85,15.85,-61.15,16.55],spirit:true});
D('gp',`Damoiseau -61.37 16.4 | Bielle -61.28 15.95 | Longueteau -61.67 16.03 = karukera | Reimonenq -61.73 16.25 | Bologne -61.72 16.0 | Père Labat -61.33 15.89 = pere labat,poisson | Montebello -61.65 16.15`);
C('re','La Réunion',[55.53,-21.12],{poly:'REU',bb:[55.2,-21.4,55.85,-20.85],spirit:true,alias:'reunion'});
D('re',`Savanna 55.52 -20.94 | Rivière du Mât 55.68 -21.06 = riviere du mat | Isautier 55.43 -21.3`);

/* ================= EUROPE ================= */
C('it','Italie',[12.5,42.8],{poly:'ITA',bb:[6.6,36.6,18.6,47.1],alias:'italia,italy'});
R('it','piemont','Piémont',[8.0,44.7],{alias:'piemonte,piedmont'});
A('piemont',`Barolo 7.94 44.61 | Barbaresco 8.08 44.72 | Barbera d’Alba 8.02 44.68 | Barbera d’Asti 8.2 44.85 | Dolcetto d’Alba 8.0 44.6 | Langhe 8.05 44.58 | Roero 7.95 44.78 | Nebbiolo d’Alba 7.98 44.72 | Gavi 8.8 44.69 = cortese di gavi | Moscato d’Asti 8.2 44.72 = asti spumante | Gattinara 8.37 45.62 | Ghemme 8.42 45.6`);
L('piemont/barolo',`Cannubi 7.945 44.615 | Brunate 7.935 44.627 | Rocche dell’Annunziata 7.952 44.633 | Bussia 7.965 44.585 | Monprivato 7.97 44.596`);
R('it','toscane','Toscane',[11.2,43.4],{alias:'toscana,tuscany'});
A('toscane',`Chianti Classico 11.3 43.5 | Chianti 11.35 43.65 | Brunello di Montalcino 11.49 43.06 = montalcino,rosso di montalcino | Vino Nobile di Montepulciano 11.78 43.09 = montepulciano | Bolgheri 10.61 43.23 = bolgheri sassicaia | Morellino di Scansano 11.33 42.68 | Vernaccia di San Gimignano 11.04 43.47 | Maremma Toscana 11.1 42.75 | Toscana IGT 11.2 43.25 = igt toscana`);
R('it','venetie','Vénétie',[11.6,45.5],{alias:'veneto'});
A('venetie',`Amarone della Valpolicella 10.9 45.53 = valpolicella,amarone,ripasso | Soave 11.25 45.42 | Prosecco 12.2 45.85 = conegliano valdobbiadene,valdobbiadene | Bardolino 10.72 45.55 | Lugana 10.6 45.45`);
R('it','frioul','Frioul',[13.3,46.0],{alias:'friuli'});
A('frioul',`Collio 13.5 45.95 | Friuli Colli Orientali 13.4 46.1 | Friuli Grave 12.8 45.95`);
R('it','hautadige','Trentin-Haut-Adige',[11.2,46.4],{alias:'trentino,alto adige,sudtirol'});
A('hautadige',`Alto Adige 11.33 46.5 = sudtirol | Trento 11.12 46.07 = trentodoc`);
R('it','lombardie','Lombardie',[9.9,45.6],{alias:'lombardia'});
A('lombardie',`Franciacorta 10.0 45.6 | Valtellina 9.9 46.17 = sforzato | Oltrepò Pavese 9.15 44.95`);
R('it','emilie','Émilie-Romagne',[11.0,44.5],{alias:'emilia-romagna'});
A('emilie',`Lambrusco 10.9 44.65 | Romagna Sangiovese 12.0 44.2`);
R('it','marches','Marches',[13.3,43.4],{alias:'marche'});
A('marches',`Verdicchio dei Castelli di Jesi 13.2 43.5 = verdicchio | Rosso Conero 13.55 43.5`);
R('it','abruzzes','Abruzzes',[14.0,42.3],{alias:'abruzzo'});
A('abruzzes',`Montepulciano d’Abruzzo 14.05 42.3 | Trebbiano d’Abruzzo 13.95 42.25`);
R('it','campanie','Campanie',[14.8,41.0],{alias:'campania'});
A('campanie',`Taurasi 14.95 41.01 | Fiano di Avellino 14.8 40.95 | Greco di Tufo 14.85 41.02 | Falanghina 14.6 41.2`);
R('it','pouilles','Pouilles',[16.8,40.9],{alias:'puglia,apulia'});
A('pouilles',`Primitivo di Manduria 17.63 40.4 = primitivo | Salice Salentino 18.0 40.38 | Castel del Monte 16.27 41.08`);
R('it','sicile','Sicile',[14.0,37.5],{alias:'sicilia,sicily'});
A('sicile',`Etna 15.0 37.78 | Marsala 12.44 37.8 | Sicilia 14.0 37.4 = nero davola | Cerasuolo di Vittoria 14.53 36.95 | Pantelleria 11.95 36.8 = passito di pantelleria`);
R('it','sardaigne','Sardaigne',[9.0,40.0],{alias:'sardegna,sardinia'});
A('sardaigne',`Vermentino di Gallura 9.3 41.0 | Cannonau di Sardegna 9.2 40.1 = cannonau | Carignano del Sulcis 8.55 39.1`);

C('es','Espagne',[-3.7,40.3],{poly:'ESP',bb:[-9.4,36,3.3,43.8],alias:'espana,spain'});
R('es','rioja','Rioja',[-2.5,42.45]);
A('rioja',`Rioja Alta -2.85 42.55 | Rioja Alavesa -2.6 42.57 | Rioja Oriental -2.0 42.25 = rioja baja`);
R('es','castille','Castille-et-León',[-4.5,41.6],{alias:'castilla y leon'});
A('castille',`Ribera del Duero -3.9 41.65 | Rueda -4.95 41.4 | Toro -5.4 41.5 | Bierzo -6.6 42.6 | Cigales -4.7 41.75`);
R('es','catalogne','Catalogne',[1.2,41.6],{alias:'cataluna,catalunya'});
A('catalogne',`Priorat 0.8 41.2 = priorato | Montsant 0.83 41.13 | Penedès 1.7 41.35 = penedes | Cava 1.8 41.42 | Costers del Segre 0.9 41.6 | Empordà 3.0 42.3`);
R('es','galice','Galice',[-8.2,42.5],{alias:'galicia'});
A('galice',`Rías Baixas -8.7 42.4 = rias baixas,albarino | Ribeira Sacra -7.5 42.4 | Valdeorras -7.0 42.4`);
R('es','andalousie','Andalousie',[-5.5,37.2],{alias:'andalucia'});
A('andalousie',`Jerez -6.13 36.68 = xeres,sherry,manzanilla,jerez-xeres-sherry | Montilla-Moriles -4.6 37.6 | Málaga -4.42 36.72`);
R('es','navarre','Navarre',[-1.65,42.6],{alias:'navarra'});
R('es','aragon','Aragon',[-1.0,41.6]);
A('aragon',`Somontano 0.15 42.05 | Campo de Borja -1.55 41.8 | Calatayud -1.6 41.35 | Cariñena -1.2 41.33`);
R('es','levant','Levant',[-1.0,38.8],{alias:'valencia,murcia'});
A('levant',`Jumilla -1.3 38.47 | Yecla -1.12 38.6 | Alicante -0.6 38.5 | Valencia -0.6 39.3`);
R('es','mancha','Castille-La Manche',[-3.0,39.3],{alias:'la mancha,castilla-la mancha'});
R('es','canaries','Canaries',[-15.5,28.3],{alias:'canarias,tenerife,lanzarote'});

C('pt','Portugal',[-8,39.6],{poly:'PRT',bb:[-9.6,36.9,-6.1,42.2]});
R('pt','douro','Douro',[-7.5,41.15],{alias:'porto,port,vinho do porto'});
A('douro',`Cima Corgo -7.55 41.17 = pinhao | Baixo Corgo -7.8 41.16 = regua | Douro Superior -7.2 41.13`);
R('pt','vinhoverde','Vinho Verde',[-8.4,41.7],{alias:'minho'});
R('pt','dao','Dão',[-7.9,40.55],{alias:'dao'});
R('pt','bairrada','Bairrada',[-8.45,40.45]);
R('pt','alentejo','Alentejo',[-7.9,38.6]);
R('pt','lisboa','Lisboa',[-9.1,39.1],{alias:'lisbonne'});
R('pt','setubal','Setúbal',[-8.9,38.52],{alias:'moscatel de setubal,peninsula de setubal'});
R('pt','madere','Madère',[-16.95,32.75],{alias:'madeira'});

C('de','Allemagne',[10,51],{poly:'DEU',bb:[5.8,47.2,15.1,55.1],alias:'deutschland,germany'});
R('de','mosel','Moselle',[6.95,49.9],{alias:'mosel,mosel-saar-ruwer'});
R('de','rheingau','Rheingau',[8.0,50.0]); R('de','rheinhessen','Rheinhessen',[8.2,49.85]); R('de','pfalz','Palatinat',[8.15,49.3],{alias:'pfalz'});
R('de','nahe','Nahe',[7.75,49.8]); R('de','franken','Franconie',[10.0,49.8],{alias:'franken'}); R('de','baden','Bade',[7.9,48.3],{alias:'baden'}); R('de','ahr','Ahr',[7.0,50.53]);
C('at','Autriche',[14.5,47.6],{poly:'AUT',bb:[9.5,46.4,17.2,49.0],alias:'osterreich,austria'});
R('at','wachau','Wachau',[15.4,48.37]); R('at','kamptal','Kamptal',[15.68,48.5]); R('at','kremstal','Kremstal',[15.6,48.42]);
R('at','burgenland','Burgenland',[16.6,47.7]); R('at','steiermark','Styrie',[15.5,46.75],{alias:'steiermark'}); R('at','weinviertel','Weinviertel',[16.3,48.6]); R('at','wien','Vienne',[16.35,48.25],{alias:'wien'});
C('ch','Suisse',[8.2,46.8],{poly:'CHE',bb:[5.9,45.8,10.5,47.8],alias:'schweiz,switzerland'});
R('ch','valais','Valais',[7.5,46.25],{alias:'wallis'}); R('ch','vaud','Vaud',[6.75,46.5],{alias:'lavaux,dezaley,chablais'}); R('ch','geneve','Genève',[6.1,46.2]); R('ch','tessin','Tessin',[8.9,46.2],{alias:'ticino'}); R('ch','neuchatel','Neuchâtel',[6.9,46.95]);
C('gr','Grèce',[22.5,39.3],{poly:'GRC',bb:[19.5,34.8,28.3,41.8],alias:'grece,greece'});
R('gr','santorin','Santorin',[25.43,36.4],{alias:'santorini'}); R('gr','naoussa','Naoussa',[22.07,40.63]); R('gr','nemee','Némée',[22.66,37.82],{alias:'nemea'}); R('gr','crete','Crète',[24.9,35.25]);
C('hu','Hongrie',[19.4,47.2],{poly:'HUN',bb:[16.1,45.7,22.9,48.6],alias:'hungary,magyar'});
R('hu','tokaj','Tokaj',[21.4,48.12],{alias:'tokaji'}); R('hu','villany','Villány',[18.45,45.87]); R('hu','eger','Eger',[20.37,47.9]);
C('si','Slovénie',[14.8,46.1],{poly:'SVN',alias:'slovenia,brda'});
C('hr','Croatie',[16.0,45.1],{poly:'HRV',alias:'croatia'});
C('ro','Roumanie',[25.0,45.9],{poly:'ROU',alias:'romania'});
C('md','Moldavie',[28.5,47.2],{poly:'MDA',alias:'moldova'});
C('ge','Géorgie',[43.5,42.2],{poly:'GEO',alias:'georgia,sakartvelo'});
R('ge','kakheti','Kakhétie',[45.7,41.9],{alias:'kakheti'});
C('lb','Liban',[35.9,33.9],{poly:'LBN',alias:'lebanon'});
R('lb','bekaa','Bekaa',[35.95,33.85]);
C('sco','Écosse',[-4.2,57],{poly:'GBR',bb:[-7.7,54.8,-0.8,58.8],spirit:true,alias:'scotland,scotch,scotch whisky,single malt scotch whisky,royaume-uni,united kingdom'});
R('sco','speyside','Speyside',[-3.2,57.45]);
D('speyside',`The Macallan -3.205 57.485 = macallan | Glenfiddich -3.13 57.455 | The Glenlivet -3.34 57.345 = glenlivet | Aberlour -3.23 57.47 | Cardhu -3.35 57.45 | The Balvenie -3.12 57.452 = balvenie | Glenfarclas -3.32 57.43 | Glen Grant -3.2 57.53 | Mortlach -3.115 57.44 | Cragganmore -3.39 57.41 | BenRiach -3.29 57.61 = benriach | Glenrothes -3.21 57.52 | Craigellachie -3.19 57.49 | Strathisla -2.96 57.55 | Glen Moray -3.34 57.64 | GlenAllachie -3.22 57.46 = glenallachie | Knockando -3.34 57.46 | Speyburn -3.1 57.55 | Tamdhu -3.37 57.47 | Longmorn -3.25 57.6 | Linkwood -3.3 57.63 | Benromach -3.62 57.6 | Aultmore -2.98 57.58 | Glen Elgin -3.25 57.62`);
R('sco','islay','Islay',[-6.2,55.75]);
D('islay',`Ardbeg -6.108 55.641 | Lagavulin -6.127 55.636 | Laphroaig -6.152 55.63 | Bowmore -6.29 55.757 | Bruichladdich -6.36 55.766 = port charlotte,octomore | Caol Ila -6.11 55.855 | Bunnahabhain -6.126 55.884 | Kilchoman -6.43 55.79 | Ardnahoe -6.12 55.87`);
R('sco','highlands','Highlands',[-4.4,57.2]);
D('highlands',`Dalmore -4.24 57.69 | Glenmorangie -4.05 57.82 | Oban -5.47 56.41 | Clynelish -3.9 58.0 | Dalwhinnie -4.24 56.94 | Aberfeldy -3.85 56.62 | Glengoyne -4.36 56.0 | Edradour -3.72 56.7 | Ben Nevis -5.08 56.83 | Old Pulteney -3.09 58.44 = pulteney | Balblair -4.16 57.83 | GlenDronach -2.72 57.48 = glendronach | Deanston -4.07 56.19 | Tomatin -3.99 57.33 | Royal Lochnagar -3.21 57.04 | Glen Garioch -2.4 57.3 | Tullibardine -3.75 56.27 | Ardmore -2.74 57.36 | Wolfburn -3.55 58.6`);
R('sco','iles','Îles',[-5.8,57.2],{alias:'islands,island'});
D('iles',`Talisker -6.356 57.302 | Highland Park -2.954 58.97 | Scapa -2.98 58.957 | Isle of Jura -5.95 55.84 = jura | Arran -5.3 55.7 = lochranza,lagg | Tobermory -6.06 56.62 = ledaig | Torabhaig -5.83 57.12 | Raasay -6.04 57.38`);
R('sco','lowlands','Lowlands',[-3.6,55.85]);
D('lowlands',`Auchentoshan -4.44 55.92 | Glenkinchie -2.89 55.89 | Bladnoch -4.44 54.86 | Kingsbarns -2.66 56.3 | Annandale -3.27 55.0 | Daftmill -3.1 56.33`);
R('sco','campbeltown','Campbeltown',[-5.6,55.43]);
D('campbeltown',`Springbank -5.607 55.425 = longrow,hazelburn | Glen Scotia -5.6 55.423 | Glengyle -5.609 55.427 = kilkerran`);
C('ie','Irlande',[-8.0,53.3],{poly:'IRL',bb:[-10.7,51.3,-5.4,55.5],spirit:true,alias:'ireland,irish whiskey,eire'});
D('ie',`Midleton -8.17 51.92 = jameson,redbreast,powers,green spot | Bushmills -6.52 55.2 | Teeling -6.27 53.34 | Cooley -6.27 54.0 = connemara,kilbeggan | Tullamore -7.49 53.27 = tullamore dew | Dingle -10.28 52.14 | West Cork -9.22 51.55 | Waterford -7.11 52.26`);

/* ================= AMÉRIQUES ================= */
C('us','États-Unis',[-98,39],{poly:'USA',bb:[-125,24,-66,50],alias:'usa,etats unis,united states,amerique'});
R('us','californie','Californie',[-120.5,37.5],{alias:'california'});
A('californie',`Napa Valley -122.35 38.45 = napa,oakville,rutherford,stags leap | Sonoma -122.85 38.45 = sonoma county,sonoma coast | Russian River Valley -122.88 38.5 | Paso Robles -120.7 35.63 | Santa Barbara -120.2 34.65 = santa rita hills,sta rita hills,santa ynez | Lodi -121.27 38.13 | Mendocino -123.2 39.2 | Santa Cruz Mountains -122.1 37.15 | Central Coast -120.9 35.9`);
R('us','oregon','Oregon',[-123.1,44.9]);
A('oregon',`Willamette Valley -123.1 45.1 = dundee hills`);
R('us','washington','Washington',[-119.5,46.6]);
A('washington',`Columbia Valley -119.5 46.3 | Walla Walla -118.33 46.07`);
R('us','newyork','New York',[-76.5,42.8]); A('newyork',`Finger Lakes -77.0 42.6`);
R('us','kentucky','Kentucky',[-85.0,37.8],{spirit:true,alias:'bourbon,kentucky straight bourbon'});
D('kentucky',`Buffalo Trace -84.87 38.22 = eagle rare,blanton,weller | Maker’s Mark -85.35 37.65 = makers mark | Woodford Reserve -84.82 38.11 | Wild Turkey -84.95 38.0 | Four Roses -84.98 38.03 | Heaven Hill -85.47 37.8 = elijah craig,evan williams | Jim Beam -85.6 37.97 = knob creek,bookers | Michter’s -85.75 38.25 = michters | Bulleit -85.5 38.1`);
R('us','tennessee','Tennessee',[-86.5,35.7],{spirit:true});
D('tennessee',`Jack Daniel’s -86.37 35.28 = jack daniels | George Dickel -86.15 35.4`);
C('ca','Canada',[-96,56],{poly:'CAN',bb:[-128,42,-55,60]});
R('ca','okanagan','Okanagan',[-119.5,49.8],{alias:'colombie-britannique,british columbia'}); R('ca','niagara','Niagara',[-79.2,43.15],{alias:'ontario'});
C('mx','Mexique',[-102.5,23.6],{poly:'MEX',bb:[-117,14.5,-86.7,32.7],spirit:true,alias:'mexico'});
R('mx','jalisco','Jalisco',[-103.6,20.7],{alias:'tequila'});
A('jalisco',`Tequila -103.84 20.88 = valle de tequila | Los Altos -102.4 20.85 = highlands jalisco,arandas`);
R('mx','oaxaca','Oaxaca',[-96.7,17.0],{alias:'mezcal'});
C('cu','Cuba',[-79.5,21.8],{poly:'CUB',spirit:true});
D('cu',`Havana Club -82.37 23.12 = havana | Santiago de Cuba -75.82 20.02`);
C('jm','Jamaïque',[-77.3,18.1],{poly:'JAM',spirit:true,alias:'jamaica'});
D('jm',`Appleton Estate -77.73 18.18 = appleton | Hampden -77.73 18.43 | Worthy Park -77.15 18.15 | Long Pond -77.6 18.45 | Clarendon -77.24 17.95 = monymusk`);
C('bb','Barbade',[-59.55,13.18],{poly:'BRB',spirit:true,alias:'barbados'});
D('bb',`Mount Gay -59.6 13.3 | Foursquare -59.53 13.1 | Saint Nicholas Abbey -59.6 13.27 = st nicholas abbey`);
C('do','Rép. dominicaine',[-70.5,18.9],{poly:'DOM',spirit:true,alias:'republique dominicaine,dominican republic'});
D('do',`Brugal -70.7 19.8 | Barceló -70.9 18.48 = barcelo | Oliver & Oliver -70.7 19.45`);
C('gt','Guatemala',[-90.4,15.6],{poly:'GTM',spirit:true});
D('gt',`Zacapa -91.52 14.84 = ron zacapa,botran`);
C('gy','Guyana',[-58.9,5.0],{poly:'GUY',spirit:true});
D('gy',`Diamond -58.17 6.73 = el dorado,demerara`);
C('tt','Trinité-et-Tobago',[-61.3,10.45],{poly:'TTO',spirit:true,alias:'trinidad'});
D('tt',`Angostura -61.5 10.65`);
C('ve','Venezuela',[-66.0,7.5],{poly:'VEN',spirit:true});
D('ve',`Diplomático -69.4 10.06 = diplomatico | Santa Teresa -67.3 10.2`);
C('pe','Pérou',[-75.0,-9.5],{poly:'PER',alias:'peru,pisco'});
R('pe','ica','Ica',[-75.73,-14.07]);
C('cl','Chili',[-71.0,-35.0],{poly:'CHL',bb:[-76,-46,-66,-27],alias:'chile'});
A('cl',`Valle de Maipo -70.6 -33.65 = maipo | Colchagua -71.2 -34.6 = rapel | Casablanca -71.4 -33.3 | Aconcagua -70.8 -32.8 | Maule -71.6 -35.5 | Leyda -71.6 -33.6 = san antonio | Limarí -71.2 -30.6 = limari | Elqui -70.9 -30.0 | Itata -72.3 -36.5 | Bío-Bío -72.5 -37.4 = bio bio`);
C('ar','Argentine',[-65,-35],{poly:'ARG',bb:[-73.6,-55,-53.6,-21.8],alias:'argentina'});
R('ar','mendoza','Mendoza',[-68.85,-33.0]);
A('mendoza',`Valle de Uco -69.2 -33.6 = uco,tupungato,gualtallary | Luján de Cuyo -68.9 -33.05 = lujan de cuyo,agrelo,perdriel | Maipú -68.78 -32.98 = maipu`);
R('ar','salta','Salta',[-65.97,-26.07],{alias:'cafayate,calchaqui'}); R('ar','patagonie','Patagonie',[-68.3,-38.9],{alias:'patagonia,neuquen,rio negro'}); R('ar','sanjuan','San Juan',[-68.5,-31.5]);
C('uy','Uruguay',[-56.0,-32.8],{poly:'URY'});
R('uy','canelones','Canelones',[-56.0,-34.6]);

/* ================= AFRIQUE, ASIE, OCÉANIE ================= */
C('za','Afrique du Sud',[22,-31],{poly:'ZAF',bb:[16.4,-34.9,32.9,-22.1],alias:'south africa'});
A('za',`Stellenbosch 18.86 -33.93 | Franschhoek 19.12 -33.9 | Paarl 18.97 -33.73 | Swartland 18.7 -33.35 | Constantia 18.42 -34.03 | Hemel-en-Aarde 19.3 -34.38 = walker bay,hermanus | Elgin 19.05 -34.2 | Robertson 19.88 -33.8 | Cape Point 18.4 -34.2`);
C('au','Australie',[134,-26],{poly:'AUS',bb:[112.9,-43.7,153.7,-10.6],alias:'australia'});
R('au','ausud','Australie-Méridionale',[138.7,-34.8],{alias:'south australia'});
A('ausud',`Barossa Valley 138.95 -34.55 = barossa | Eden Valley 139.1 -34.6 | McLaren Vale 138.55 -35.22 | Clare Valley 138.6 -33.83 | Coonawarra 140.83 -37.28 | Adelaide Hills 138.8 -35.0 | Langhorne Creek 139.03 -35.3`);
R('au','victoria','Victoria',[145,-37.5]);
A('victoria',`Yarra Valley 145.5 -37.7 | Mornington Peninsula 145.05 -38.35 | Heathcote 144.7 -36.9 | Rutherglen 146.45 -36.05`);
R('au','nsw','Nouvelle-Galles du Sud',[149.5,-33],{alias:'new south wales'}); A('nsw',`Hunter Valley 151.3 -32.75 = hunter`);
R('au','auouest','Australie-Occidentale',[116,-32.5],{alias:'western australia'}); A('auouest',`Margaret River 115.1 -33.95 | Great Southern 117.6 -34.7`);
R('au','tasmanie','Tasmanie',[147.0,-42.0],{alias:'tasmania'});
C('nz','Nouvelle-Zélande',[172.5,-41.5],{poly:'NZL',bb:[166,-47.5,178.7,-34.3],alias:'new zealand'});
A('nz',`Marlborough 173.9 -41.5 | Central Otago 169.2 -45.05 | Hawke’s Bay 176.8 -39.6 = hawkes bay | Martinborough 175.45 -41.2 = wairarapa | Waipara 172.75 -43.05 = north canterbury | Nelson 173.1 -41.3 | Gisborne 177.9 -38.6`);
C('jp','Japon',[138.5,36.5],{poly:'JPN',bb:[129.5,31,146,45.5],alias:'japan'});
D('jp',`Yamazaki 135.67 34.89 | Hakushu 138.3 35.85 | Yoichi 140.78 43.19 | Miyagikyo 140.65 38.3 | Chichibu 139.08 35.99 | Mars Shinshu 137.95 35.75 | Fuji Gotemba 138.93 35.3 | Akkeshi 144.85 43.03 | Chita 136.87 34.98`);
R('jp','yamanashi','Yamanashi',[138.6,35.65],{alias:'koshu'});
C('tw','Taïwan',[121,23.7],{poly:'TWN',spirit:true,alias:'taiwan'});
D('tw',`Kavalan 121.73 24.68`);
C('in','Inde',[79,22],{poly:'IND',spirit:true,alias:'india'});
D('in',`Amrut 77.4 12.85 | Paul John 74.0 15.4`);

/* fiches courtes reprises de l'aperçu */
info('rhonenord/coterotie','Syrah, viognier (jusqu’à 20 %)','Schistes et micaschistes','Rouges fins, floraux');
info('rhonenord/saintjoseph','Syrah ; marsanne, roussanne en blanc','Granites et gneiss','Rouges frais, poivrés');
info('rhonenord/hermitage','Syrah ; marsanne, roussanne','Granites, alluvions, lœss','Rouges de grande garde');
info('rhonenord/crozeshermitage','Syrah ; marsanne, roussanne','Alluvions, galets','Rouges fruités, blancs floraux');
info('rhonesud/vaqueyras','Grenache, syrah, mourvèdre','Terrasses caillouteuses, sables, garrigues','Rouges généreux, épicés');
info('rhonesud/chateauneufdupape','Grenache, syrah, mourvèdre et dix autres','Galets roulés, sables, calcaires','Rouges amples, solaires');
info('chablisien/chablis1ercru','Chardonnay','Marnes kimméridgiennes','Blancs tendus, salins');
info('cotenuits/gevreychambertin','Pinot noir','Calcaires et marnes','Rouges puissants, profonds');
info('touraine/vouvray','Chenin blanc','Argiles à silex sur tuffeau','Du sec au moelleux, et des bulles');
info('medoc/pauillac','Cabernet sauvignon, merlot','Croupes de graves','Rouges puissants, de garde');
info('provence/bandol','Mourvèdre, grenache, cinsault','Calcaires et grès en restanques','Rouges de garde, rosés vineux');
info('cognac/grandechampagne','Ugni blanc','Craies tendres','Eaux-de-vie fines, de très longue garde');
info('piemont/barolo','Nebbiolo','Marnes calcaires','Rouges austères, de très longue garde');
info('rioja/riojaalta','Tempranillo, garnacha, graciano','Argilo-calcaires, alluvions','Rouges élevés en fût');
info('douro/cimacorgo','Touriga nacional, touriga franca','Schistes en terrasses','Rouges denses et portos');

/* ================= FLEUVES ================= */
const RIVERS = [
 {name:'le Rhône', pts:[[4.83,45.76],[4.86,45.6],[4.8,45.45],[4.78,45.3],[4.83,45.12],[4.86,45.03],[4.88,44.92],[4.76,44.6],[4.68,44.3],[4.74,44.05],[4.81,43.95],[4.63,43.68]]},
 {name:'la Gironde', pts:[[-1.05,45.6],[-0.9,45.4],[-0.75,45.25],[-0.62,45.08],[-0.55,45.0]]},
 {name:'la Garonne', pts:[[-0.55,45.0],[-0.56,44.84],[-0.4,44.66],[-0.2,44.5]]},
 {name:'la Dordogne', pts:[[-0.55,45.0],[-0.3,44.93],[-0.1,44.86],[0.2,44.85]]},
 {name:'la Loire', pts:[[-2.1,47.28],[-1.55,47.21],[-0.6,47.42],[0.1,47.23],[0.7,47.4],[1.3,47.55],[2.1,47.6],[2.9,47.4],[3.05,47.0]]},
 {name:'la Saône', pts:[[4.83,45.76],[4.85,46.3],[4.9,46.8],[5.0,47.1]]},
 {name:'le Douro', pts:[[-8.65,41.14],[-8.2,41.08],[-7.8,41.16],[-7.55,41.17],[-7.2,41.13],[-6.9,41.2]]},
 {name:'la Moselle', pts:[[6.36,49.47],[6.6,49.7],[6.9,49.88],[7.07,49.95],[7.2,50.05],[7.6,50.36]]},
 {name:'le Rhin', pts:[[7.6,47.6],[7.8,48.6],[8.2,49.0],[8.45,49.5],[8.3,49.97],[7.9,50.0],[7.6,50.35]]},
 {name:'le Danube', pts:[[15.0,48.22],[15.4,48.38],[15.6,48.41],[16.4,48.2],[17.1,48.1]]},
 {name:'la Spey', pts:[[-4.3,57.05],[-3.8,57.3],[-3.35,57.42],[-3.15,57.5],[-3.1,57.67]]},
];

/* ================= RATTACHEMENT D'UN VIN ================= */
const all = Object.values(G);
const keysOf = n => [n.name].concat(n.alias).map(N).filter(k=>k.length>=3);
const IDX = all.map(n=>({n, keys: keysOf(n)}));
const depth = n => { let d=0, x=n; while(x && x.parent){ d++; x=G[x.parent]; } return d; };
function within(n, root){ let x=n; while(x){ if(x.id===root) return true; x=x.parent?G[x.parent]:null; } return false; }
const RANK = {'pays':1,'région':2,'sous-région':3,'appellation':4,'distillerie':5,'lieu':5};
/* meilleur nœud dont un nom ou un alias égale (puis est contenu dans) le texte */
function find(text, opt){
  const t = N(text); if(t.length<3) return null;
  let best=null, bs=-1;
  for(const {n, keys} of IDX){
    if(n.id==='world') continue;
    if(opt.levels && !opt.levels.includes(n.lvl)) continue;
    if(opt.root && !within(n, opt.root)) continue;
    for(const k of keys){
      let s = -1;
      if(k===t) s = 1000 + k.length;
      else if(k.length>=4 && t.includes(k)) s = k.length*10;
      else if(opt.loose && t.length>=5 && k.includes(t)) s = t.length*5;
      if(s<0) continue;
      if(opt.spirit!=null && n.spirit!==opt.spirit) s -= 3;
      s += RANK[n.lvl]||0;
      if(s>bs){ bs=s; best=n; }
    }
  }
  return best;
}
function refineLieu(n, w){
  if(!n || !n.children.length) return n;
  const txt = N([w.name, w.appellation, w.subregion].join(' '));
  let best=null, bl=0;
  n.children.forEach(c=>{ const k=G[c]; if(k.lvl!=='lieu') return; keysOf(k).forEach(key=>{ if(key.length>=4 && txt.includes(key) && key.length>bl){ best=k; bl=key.length; } }); });
  return best || n;
}
/* renvoie l'identifiant du nœud le plus précis pour un vin, ou null */
function locate(w){
  if(w.geo && G[w.geo]) return w.geo;
  const sp = w.kind==='spirit';
  let country = w.country ? find(w.country, {levels:['pays'], spirit:null}) : null;
  /* outre-mer : « France » sur l'étiquette, mais Martinique, Guadeloupe ou Réunion dans la région */
  const om = find([w.region, w.appellation, w.subregion].join(' '), {levels:['pays']});
  if(om && ['mq','gp','re'].includes(om.id) && (!country || country.id==='fr')) country = om;
  const root = country ? country.id : null;
  const o = (lv, extra) => Object.assign({levels:lv, root, spirit: sp}, extra||{});
  let n = null;
  if(sp && w.producer) n = find(w.producer, o(['distillerie'], {loose:true})) || find(w.name||'', o(['distillerie']));
  if(!n && w.appellation) n = find(w.appellation, o(['appellation','sous-région','région','pays']));
  if(n && n.lvl==='pays' && !sp && w.region){ const r = find(w.region, o(['région','sous-région','appellation'])); if(r) n = r; }
  if(!n && w.subregion) n = find(w.subregion, o(['appellation','sous-région','région']));
  if(!n && w.region) n = find(w.region, o(['région','sous-région','appellation']));
  if(n && ['région','sous-région'].includes(n.lvl) && w.subregion){ const s = find(w.subregion, {levels:['sous-région','appellation'], root:n.id}); if(s) n = s; }
  if(!n && !sp && w.producer){ const d = find(w.producer, o(['distillerie'])); if(d && d.spirit===false) n = d; }
  if(!n) n = country;
  if(n && root && !within(n, root)) n = country;
  n = refineLieu(n, w);
  return n ? n.id : null;
}

/* lieux ajoutés à la volée grâce aux coordonnées données par l'IA (appellation absente du référentiel) */
const VIRT = new Set();
function clearVirtual(){ VIRT.forEach(id=>{ const n=G[id]; if(n && n.parent && G[n.parent]) G[n.parent].children = G[n.parent].children.filter(c=>c!==id); delete G[id]; }); VIRT.clear(); }
function virtual(parentId, name, lvl, ll, spirit){
  const id = 'v:'+parentId+'/'+N(name);
  if(!G[id]){ add(id, name, lvl, ll, parentId, {spirit}); VIRT.add(id); }
  return id;
}
/* rattache chaque vin : {wineId: nodeId} ; les vins non placés sont absents */
function placeAll(wines){
  clearVirtual();
  const out = {};
  for(const w of wines){
    let id = locate(w);
    const lat = +w.lat, lon = +w.lon, hasLL = isFinite(lat) && isFinite(lon) && w.lat!=null && w.lon!=null && Math.abs(lat)<=90 && Math.abs(lon)<=180;
    if(hasLL){
      const sp = w.kind==='spirit';
      const label = sp ? (w.producer || w.name) : (w.appellation || w.subregion || w.region);
      if(!id && w.country){ id = virtual('world', w.country.trim(), 'pays', [lon,lat], sp); }
      else if(!id && label){ id = virtual('world', label, 'pays', [lon,lat], sp); }
      else if(id && label && ['pays','région','sous-région'].includes(G[id].lvl) && N(label)!==N(G[id].name)){
        id = virtual(id, label, sp ? 'distillerie' : 'appellation', [lon,lat], sp);
      }
    }
    if(id) out[w.id] = id;
  }
  return out;
}
function anc(id){ const out=[]; let x=G[id]; while(x){ out.unshift(x.id); x=x.parent?G[x.parent]:null; } return out; }
const country = id => { const a=anc(id); return a[1] ? G[a[1]] : null; };
const region = id => { const a=anc(id); return a[2] ? G[a[2]] : null; };

return {G, RIVERS, locate, placeAll, anc, country, region, norm:N};
})();
