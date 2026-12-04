// INFERNO: THE NINTH LOCK — narrative & content data
// A Dantean inferno reconstructed from biblical imagery, apocryphal traditions,
// classical mythology, and original dark-fantasy design.
'use strict';

const SETTING_LINE = 'A Dantean inferno reconstructed from biblical imagery, apocryphal traditions, classical mythology, and original dark-fantasy design.';

const PROLOGUE = [
  `Before the first morning there was a war in the high places. You remember light. You remember a choice. You do not remember what you chose.`,
  `They say you fell for nine days. You counted something else on the way down: nine Locks, iron hearts set in the floor of the dark, one for every circle of the pit.`,
  `The Seraphic Record says pride cast you down. The Infernal Charter says you were made for this kingdom, and have only come home.`,
  `Both books are written in your handwriting.`
];

const ORD = ['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth'];

const REWARDS = [
  {name:'Brimstone Scatter', desc:'A horn of black iron that coughs burning ash. Weapon 2.'},
  {name:'Wings of the Fall', desc:'The memory of flight returns in bursts. SHIFT to dash; you cannot be harmed mid-dash.'},
  {name:'The Sated Vessel', desc:'Your body remembers being larger. Maximum vitality +25.'},
  {name:"Seraph's Thorn", desc:'A rapid thornbow that once guarded a gate you no longer remember. Weapon 3.'},
  {name:'Wrath of the Morning', desc:'Press Q to release a nova of white fire. Recharges over time.'},
  {name:'Fallen Star', desc:'A captured star in an iron cage. Detonates on impact. Weapon 4.'},
  {name:'Blood Pact', desc:'Every soul you unmake returns a little vitality to you.'},
  {name:'The Morning Star', desc:'A lance of your first light. Pierces every foe in a line. Fed by harvested souls. Weapon 5.'},
  {name:'—', desc:''}
];

// look: body, trim, eye colors + feature flags
const CIRCLES = [
{
  name:'Limbo', sub:'The First Circle · The Unbaptized',
  epi:`No fire here. Only a grey and patient sky that never learned your name. The virtuous sit without sin and without hope. They were not damned. They were merely not chosen.`,
  pal:{walls:[[96,100,114],[78,82,96],[118,116,126],[70,76,104]], kinds:['brick','block','panel','vein'],
       floor:[62,64,70], ceil:[30,32,42], fog:[38,42,56], acc:[170,190,240], proj:[170,200,255]},
  fogD:10, drone:55, sky:0,
  ecol:[[120,124,140],[200,210,230],[170,200,255]],
  en:{shade:'Hollow Saint', imp:'Grey Cantor', wisp:'Unlit Candle', brute:'Stone Philosopher'},
  types:['shade','shade','wisp','imp'],
  minis:[
    {name:'The Lantern Without Saint', title:'Warden of the First Seal', kind:'wisp', hp:340, scale:1.5, z:.5, spd:1.8,
     look:{body:[150,170,210],trim:[230,240,255],eye:[120,180,255]}, atk:['fan','homing'], atk2:['fan','homing','ring'], cd:2.0, pspd:5},
    {name:'Choir of the Unnamed', title:'Warden of the First Seal', kind:'shade', hp:380, scale:1.4, spd:1.4,
     look:{body:[110,112,130],trim:[220,220,235],eye:[200,220,255],halo:1}, atk:['summon','ring'], atk2:['ring','summon','fan'], cd:2.3, pspd:4.5}
  ],
  boss:{name:'The Grey Magistrate', title:'Who Weighs the Unweighed', kind:'boss', hp:1100, scale:1.9, spd:1.4,
     look:{body:[100,104,120],trim:[210,214,230],eye:[160,200,255],tail:1,eyes:2},
     atk:['fan','mark','ring'], atk2:['spiral','teleport','mark','fan'], cd:2.0, pspd:5,
     intro:`"Another soul without a verdict? No. You, I know. You signed the warrant for this place."`,
     death:`"Then judge yourself, Morningstar. No one else ever will."`},
  lore:[
    {src:'Seraphic Record · Folio I', t:`The Bright One was given the keys of dawn. He asked what lay beneath the dawn. He was told: nothing. He did not believe it.`},
    {src:'Infernal Charter · Article the First', t:`Before the war, a pit was dug. Before the pit, a king was named to keep it. The name was erased from Heaven's copy.`},
    {src:'A Memory', t:`A grove of grey philosophers. They looked up as you passed and one of them said, gently: "You too were never asked."`}
  ],
  done:`The First Lock turns in your palm like a stopped heart. Somewhere far above, a bell rings once. Neither Heaven nor Hell will tell you whether it was a welcome or a warning.`
},
{
  name:'Lust', sub:'The Second Circle · The Carnal',
  epi:`A wind that has never once been still, carrying lovers who chose a single moment over eternity, and who would, if asked, choose it again.`,
  pal:{walls:[[110,70,120],[88,56,104],[140,90,140],[120,50,110]], kinds:['block','brick','vein','vein'],
       floor:[64,40,70], ceil:[24,14,34], fog:[60,30,74], acc:[255,120,220], proj:[255,110,210]},
  fogD:9, drone:62, sky:1,
  ecol:[[150,80,150],[255,190,240],[255,120,220]],
  en:{shade:'Tempest Thrall', imp:'Ember Siren', wisp:'Kiss-Wraith', brute:'Storm-Bound'},
  types:['shade','wisp','wisp','imp'],
  minis:[
    {name:'The Tempest Bride', title:'Warden of the Second Seal', kind:'shade', hp:430, scale:1.5, spd:2.0,
     look:{body:[170,90,170],trim:[255,220,250],eye:[255,140,230],halo:1}, atk:['spiral','fan'], atk2:['spiral','fan','wall'], cd:2.1, pspd:5.5},
    {name:'The Twin Who Would Not Part', title:'Warden of the Second Seal', kind:'imp', hp:460, scale:1.6, spd:2.2,
     look:{body:[160,60,120],trim:[255,180,220],eye:[255,80,180]}, atk:['charge','ring'], atk2:['charge','ring','fan'], cd:2.0, pspd:5.5}
  ],
  boss:{name:'Asmodel, Wind of Wanting', title:'First of the Restless Choir', kind:'boss', hp:1350, scale:2.0, spd:2.0,
     look:{body:[150,70,150],trim:[255,200,240],eye:[255,120,220],wings:1,eyes:2,halo:1},
     atk:['wall','spiral','charge'], atk2:['nova','homing','spiral','charge'], cd:1.9, pspd:5.5,
     intro:`"You came down so fast, Bright One. Was it love that pushed you? Or were you pushed?"`,
     death:`"Ask Heaven... what it loved more than you."`},
  lore:[
    {src:'Seraphic Record · Folio II', t:`He loved the Throne so greatly that he wished to sit in it. This is the oldest sin: to mistake love for ownership.`},
    {src:'Infernal Charter · Article the Second', t:`Heaven's love is a law. Hell's law is a love. The Charter does not say which is the crueler.`},
    {src:'A Memory', t:`A voice you loved said "stay." Another voice said "go." You cannot remember which voice was your own.`}
  ],
  done:`The Second Lock is warm, as if someone had been holding it a very long time, waiting for you specifically. The wind dies as you take it. For one moment, every lover in the storm looks at you.`
},
{
  name:'Gluttony', sub:'The Third Circle · The Ravenous',
  epi:`Cold rain, black mud, and the endless meal of those who ate the world and called it hunger.`,
  pal:{walls:[[90,96,60],[74,70,48],[110,90,60],[100,70,50]], kinds:['block','vein','brick','vein'],
       floor:[50,48,32], ceil:[26,28,22], fog:[44,48,34], acc:[180,220,90], proj:[190,230,80]},
  fogD:8, drone:48, sky:1,
  ecol:[[110,110,70],[200,200,140],[200,240,80]],
  en:{shade:'Mire Glutton', imp:'Spitting Hog-Imp', wisp:'Rot Fly', brute:'The Bloated'},
  types:['shade','imp','wisp','brute'],
  minis:[
    {name:'Maw of the Sodden Feast', title:'Warden of the Third Seal', kind:'brute', hp:560, scale:1.7, spd:1.3,
     look:{body:[120,110,70],trim:[230,220,160],eye:[210,250,90],eyes:3}, atk:['ring','summon'], atk2:['ring','summon','charge'], cd:2.2, pspd:4.8},
    {name:'The Swollen Deacon', title:'Warden of the Third Seal', kind:'shade', hp:520, scale:1.6, spd:1.4,
     look:{body:[100,96,60],trim:[220,210,150],eye:[190,240,80],horns:1}, atk:['homing','mark'], atk2:['homing','mark','fan'], cd:2.0, pspd:5}
  ],
  boss:{name:'The Three-Throated Hunger', title:'Hound of the Rain-Gate', kind:'hound', hp:1650, scale:1.75, spd:2.0,
     look:{body:[96,84,56],trim:[220,200,140],eye:[220,255,80],faces:3,horns:1,eyes:2,tail:1},
     atk:['charge','fan','summon'], atk2:['nova','charge','spiral','fan'], cd:1.9, pspd:5.2,
     intro:`"Three mouths. One for what you were. One for what you are. One for what you will become. All of them starving."`,
     death:`"Even full... we are... still... hungry."`},
  lore:[
    {src:'Seraphic Record · Folio III', t:`He was offered all things beneath the firmament and refused them, for he wanted the firmament also.`},
    {src:'Infernal Charter · Article the Third', t:`The King of the Pit shall be fed by no one, and shall feed no one, and shall be the only creature here who is not hungry.`},
    {src:'A Memory', t:`You remember refusing a cup offered with both hands. You do not remember whether it was poison or communion.`}
  ],
  done:`The Third Lock fills you like a meal you did not ask for. Your body remembers being larger than this. The rain keeps falling, but no longer on you.`
},
{
  name:'Greed', sub:'The Fourth Circle · The Hoarders and the Wasters',
  epi:`Two hosts push great weights in opposite circles, crashing together forever, each cursing the other for the very same sin.`,
  pal:{walls:[[140,110,50],[110,86,40],[170,140,60],[150,100,40]], kinds:['panel','block','panel','brick'],
       floor:[80,62,30], ceil:[34,24,12], fog:[60,44,20], acc:[255,210,80], proj:[255,210,70]},
  fogD:10, drone:58, sky:0,
  ecol:[[150,120,60],[255,230,140],[255,210,60]],
  en:{shade:'Tithe-Shade', imp:'Usurer Imp', wisp:'Coin Wisp', brute:'Bullion Golem'},
  types:['shade','imp','wisp','brute'],
  minis:[
    {name:'The Tithe Collector', title:'Warden of the Fourth Seal', kind:'imp', hp:600, scale:1.7, spd:1.9,
     look:{body:[150,110,50],trim:[255,230,130],eye:[255,220,60]}, atk:['fan','mark'], atk2:['fan','mark','teleport'], cd:1.9, pspd:5.8},
    {name:'The Gilded Penitent', title:'Warden of the Fourth Seal', kind:'brute', hp:680, scale:1.7, spd:1.2,
     look:{body:[180,140,60],trim:[255,240,170],eye:[255,200,60],horns:0}, atk:['wall','ring'], atk2:['wall','ring','charge'], cd:2.1, pspd:5}
  ],
  boss:{name:'Mammon-That-Weighs', title:'Keeper of the Brass Scale', kind:'boss', hp:1950, scale:2.1, spd:1.5,
     look:{body:[150,116,50],trim:[255,225,120],eye:[255,240,120],crown:1,eyes:3},
     atk:['wall','fan','mark'], atk2:['spiral','summon','nova','wall'], cd:1.8, pspd:5.6,
     intro:`"Everything has a price, Bright One. Heaven sold you. I kept the receipt."`,
     death:`"Spend it wisely... the truth is the only coin... they never minted."`},
  lore:[
    {src:'Seraphic Record · Folio IV', t:`He counted the stars and found one missing, and accused the Throne of theft. The missing star was himself.`},
    {src:'Infernal Charter · Article the Fourth', t:`All that falls belongs to the Pit. All that belongs to the Pit belongs to its King. Therefore, at last, you own yourself.`},
    {src:'A Memory', t:`Someone pressed a weight into your hands and said, "Carry this for all of us." You are beginning to think it was a Lock.`}
  ],
  done:`The Fourth Lock is heavy as a debt. Behind you, the great brass scale tips very slightly in your favour, and the two hosts stop pushing, uncertain, for the first time in an age.`
},
{
  name:'Wrath', sub:'The Fifth Circle · The Wrathful and the Sullen',
  epi:`The black marsh of the Styx, where the furious tear at one another on the surface and the sullen gurgle hymns from beneath the mud.`,
  pal:{walls:[[110,50,44],[80,40,40],[130,60,50],[150,40,30]], kinds:['block','brick','vein','vein'],
       floor:[44,30,30], ceil:[22,10,10], fog:[60,20,18], acc:[255,80,40], proj:[255,90,40]},
  fogD:8.5, drone:44, sky:1,
  ecol:[[140,60,50],[255,170,120],[255,70,30]],
  en:{shade:'Mire Fury', imp:'Spite Imp', wisp:'Bubble of the Sullen', brute:'Rage-Hulk'},
  types:['shade','shade','imp','brute','wisp'],
  minis:[
    {name:'The Drowned Fury', title:'Warden of the Fifth Seal', kind:'shade', hp:700, scale:1.7, spd:2.2,
     look:{body:[150,60,50],trim:[255,170,120],eye:[255,60,20],horns:1}, atk:['charge','spiral'], atk2:['charge','spiral','fan'], cd:1.8, pspd:5.6},
    {name:"The Ferryman's Hook", title:'Warden of the Fifth Seal', kind:'brute', hp:760, scale:1.7, spd:1.4,
     look:{body:[90,60,60],trim:[220,160,130],eye:[255,90,40],eyes:1}, atk:['teleport','fan'], atk2:['teleport','fan','ring'], cd:1.9, pspd:5.8}
  ],
  boss:{name:'Ira Unchained', title:'The Storm Beneath the Styx', kind:'boss', hp:2250, scale:2.2, spd:2.2,
     look:{body:[150,50,40],trim:[255,160,100],eye:[255,60,20],horns:1,eyes:2,tail:1},
     atk:['charge','ring','fan'], atk2:['charge','nova','mark','spiral'], cd:1.7, pspd:6,
     intro:`"Yes. YES. Show me the anger they gave you. Show me it was always yours."`,
     death:`"Quiet now... and you will hear... how loud you were."`},
  lore:[
    {src:'Seraphic Record · Folio V', t:`In his wrath he drew a third of the host after him. The Record does not say whether they jumped or were thrown.`},
    {src:'Infernal Charter · Article the Fifth', t:`The King shall have no anger, for anger is a wound and kings may not bleed. A later hand notes: this King bled anyway.`},
    {src:'A Memory', t:`You remember shouting a question at the Throne. You remember silence. You remember deciding that the silence was an answer.`}
  ],
  done:`The Fifth Lock hums with a fury that is not yours. Or is now. The marsh goes perfectly still as you leave it, and from beneath the mud, the sullen stop singing.`
},
{
  name:'Heresy', sub:'The Sixth Circle · The City of Dis',
  epi:`Behind red iron walls the heretics lie in open tombs of fire, still arguing with Heaven through their teeth.`,
  pal:{walls:[[120,60,40],[96,50,36],[70,60,60],[140,50,30]], kinds:['panel','brick','block','panel'],
       floor:[54,36,28], ceil:[30,12,8], fog:[80,34,16], acc:[255,130,40], proj:[255,140,50]},
  fogD:9.5, drone:52, sky:1,
  ecol:[[110,70,60],[255,190,120],[255,130,30]],
  en:{shade:'Tomb Heretic', imp:'Iron Deacon', wisp:'Censer Spirit', brute:'Wall-Guardian of Dis'},
  types:['shade','imp','imp','wisp','brute'],
  minis:[
    {name:'The Burning Abbot', title:'Warden of the Sixth Seal', kind:'shade', hp:800, scale:1.8, spd:1.6,
     look:{body:[150,70,40],trim:[255,200,120],eye:[255,150,30],halo:1}, atk:['spiral','homing'], atk2:['spiral','homing','mark'], cd:1.9, pspd:5.6},
    {name:'The Recanting Saint', title:'Warden of the Sixth Seal', kind:'shade', hp:820, scale:1.8, spd:1.8,
     look:{body:[200,190,180],trim:[255,240,200],eye:[255,100,40],halo:1,horns:1}, atk:['teleport','ring','mark'], atk2:['teleport','ring','mark','wall'], cd:1.8, pspd:5.8}
  ],
  boss:{name:'The Sexton of Dis', title:'Who Keeps the Thousand Tombs', kind:'boss', hp:2550, scale:2.2, spd:1.6,
     look:{body:[90,60,56],trim:[255,180,110],eye:[255,140,30],eyes:3,halo:1,crown:1},
     atk:['mark','wall','homing','teleport'], atk2:['spiral','summon','nova','mark'], cd:1.7, pspd:6,
     intro:`"I have buried every version of the story. Yours. Theirs. I have a grave dug for the true one too."`,
     death:`"Dig it up, then... if you dare... to read it."`},
  lore:[
    {src:'Seraphic Record · Folio VI', t:`Here the Record contradicts itself. Two pages say he fell. A third page, torn out and rebound, is labelled only: "Sent."`},
    {src:'Infernal Charter · Article the Sixth', t:`The Pit requires a lord. The Throne requires a villain. One angel may serve both purposes, provided no one asks him.`},
    {src:'A Memory', t:`You remember being told a secret, and swearing never to repeat it. You suspect the secret was your own fall, explained in advance.`}
  ],
  done:`The Sixth Lock bears a word in the old tongue: OBEDIENCE. It has been scratched out by another hand: REBELLION. That, in turn, has been scratched out by a third: NECESSITY.`
},
{
  name:'Violence', sub:'The Seventh Circle · The Violent',
  epi:`A river of boiling blood. A wood of self-ruined souls grown into thorn. A plain of burning sand beneath an unending rain of fire.`,
  pal:{walls:[[120,30,30],[80,40,30],[100,70,50],[150,20,20]], kinds:['vein','block','brick','vein'],
       floor:[70,30,24], ceil:[40,10,8], fog:[90,20,14], acc:[255,50,40], proj:[255,60,50]},
  fogD:8, drone:41, sky:1,
  ecol:[[130,40,36],[240,150,120],[255,40,30]],
  en:{shade:'Blood-River Shade', imp:'Sand-Scourge', wisp:'Thorn Harpy', brute:'Horned Penitent'},
  types:['shade','imp','wisp','brute','brute'],
  minis:[
    {name:'The Thorn-Wife of the Weeping Wood', title:'Warden of the Seventh Seal', kind:'shade', hp:900, scale:1.9, spd:1.5,
     look:{body:[80,50,40],trim:[200,120,90],eye:[255,40,40],horns:1}, atk:['ring','summon','homing'], atk2:['ring','summon','homing','spiral'], cd:1.8, pspd:5.8},
    {name:'The Centaur Reeve', title:'Warden of the Seventh Seal', kind:'brute', hp:950, scale:1.9, spd:2.0,
     look:{body:[140,70,50],trim:[240,170,120],eye:[255,60,30],horns:1}, atk:['charge','fan','wall'], atk2:['charge','fan','wall','mark'], cd:1.7, pspd:6.2}
  ],
  boss:{name:'The Bull of the Broken Ridge', title:'Who Guards the Shattered Descent', kind:'boss', hp:2900, scale:2.4, spd:2.4,
     look:{body:[120,40,30],trim:[240,160,110],eye:[255,40,20],horns:1,eyes:2,tail:1},
     atk:['charge','ring','charge','mark'], atk2:['charge','nova','spiral','wall'], cd:1.6, pspd:6.2,
     intro:`"The ridge broke when you fell, little star. I have been waiting in the rubble ever since."`,
     death:`"Go down, then... it is the only direction... you have ever known."`},
  lore:[
    {src:'Seraphic Record · Folio VII', t:`Violence against God, against neighbour, against self. The Record lists his crimes in that order. The last is underlined twice.`},
    {src:'Infernal Charter · Article the Seventh', t:`When the King returns he shall be wounded, and his wounds shall be the gates of the lower city. Enter them.`},
    {src:'A Memory', t:`A blade of light in your hand. You remember turning it toward yourself before anyone else had the chance.`}
  ],
  done:`The Seventh Lock bleeds when you hold it. It is your blood. The rain of fire parts around you like a crowd making way for a procession, or a condemned man.`
},
{
  name:'Fraud', sub:'The Eighth Circle · Malebolge',
  epi:`Ten stone ditches of the false: flatterers, simonists, sorcerers, hypocrites in gilded lead, thieves, and counsellors of deceit.`,
  pal:{walls:[[50,80,84],[40,60,66],[80,90,100],[30,90,90]], kinds:['block','panel','brick','vein'],
       floor:[30,40,42], ceil:[12,18,20], fog:[18,40,44], acc:[80,255,200], proj:[90,255,210]},
  fogD:9, drone:50, sky:0,
  ecol:[[60,100,100],[180,240,220],[80,255,200]],
  en:{shade:'Hypocrite in Leaden Cope', imp:'Forked-Tongue Imp', wisp:'False Light', brute:'Cope-Bearer'},
  types:['shade','imp','wisp','brute','imp'],
  minis:[
    {name:'The Mask Merchant', title:'Warden of the Eighth Seal', kind:'imp', hp:1000, scale:1.9, spd:2.1,
     look:{body:[60,110,110],trim:[220,255,240],eye:[100,255,210]}, atk:['teleport','fan','homing'], atk2:['teleport','fan','homing','mark'], cd:1.6, pspd:6.4},
    {name:'The Counterfeit Seraph', title:'Warden of the Eighth Seal', kind:'boss', hp:1050, scale:1.9, spd:1.7,
     look:{body:[200,210,210],trim:[255,255,255],eye:[60,255,200],wings:1,halo:1,eyes:2}, atk:['spiral','wall','mark'], atk2:['spiral','wall','mark','nova'], cd:1.7, pspd:6.2}
  ],
  boss:{name:'The Honest-Faced Wyrm', title:'Herald of Every Lie', kind:'boss', hp:3250, scale:2.4, spd:1.9,
     look:{body:[50,100,96],trim:[200,255,230],eye:[100,255,200],wings:1,tail:1,eyes:2},
     atk:['homing','wall','teleport','spiral'], atk2:['summon','nova','mark','charge','spiral'], cd:1.5, pspd:6.4,
     intro:`"I wear the face of a just man. You wear the face of a fallen one. Which of us is lying, Bright One?"`,
     death:`"I never lied to you... I only told you... what Heaven told me."`},
  lore:[
    {src:'Seraphic Record · Folio VIII', t:`[This folio is blank. In the margin, a small careful hand: "Some truths are kept for the safety of the kept."]`},
    {src:'Infernal Charter · Article the Eighth', t:`The Charter is a forgery. So is the Record. The original was a single sentence, and it was a question.`},
    {src:'A Memory', t:`You remember writing both books. You remember being asked to. You do not remember who asked.`}
  ],
  done:`The Eighth Lock is a perfect copy of itself. You check it twice. Three times. It is real. Somehow, that is worse.`
},
{
  name:'Treachery', sub:'The Ninth Circle · Cocytus',
  epi:`The lake of ice at the bottom of everything, where betrayers are frozen in the postures of their betrayal. And at its centre: the one who was first.`,
  pal:{walls:[[120,150,180],[90,120,150],[160,190,210],[70,100,150]], kinds:['block','vein','panel','vein'],
       floor:[110,130,150], ceil:[20,26,40], fog:[60,80,110], acc:[180,230,255], proj:[160,220,255]},
  fogD:9, drone:38, sky:1,
  ecol:[[120,150,180],[230,245,255],[120,220,255]],
  en:{shade:'Frozen Betrayer', imp:'Rime Imp', wisp:'Breath of Cocytus', brute:'Glacier Hulk'},
  types:['shade','imp','wisp','brute','brute','imp'],
  minis:[
    {name:'The Traitor-King of the First Ring', title:'Warden of the Ninth Seal', kind:'brute', hp:1150, scale:2.0, spd:1.6,
     look:{body:[110,140,170],trim:[240,250,255],eye:[120,220,255],horns:1}, atk:['ring','charge','summon'], atk2:['ring','charge','summon','nova'], cd:1.6, pspd:6.2},
    {name:'The Kiss That Sold', title:'Warden of the Ninth Seal', kind:'shade', hp:1100, scale:1.9, spd:2.0,
     look:{body:[150,170,190],trim:[255,255,255],eye:[255,80,80],halo:1}, atk:['teleport','homing','spiral'], atk2:['teleport','homing','spiral','mark'], cd:1.5, pspd:6.4}
  ],
  boss:{name:'Satan, the Ninth Lock', title:'Three-Faced · Six-Winged · Frozen at the Heart of All', kind:'boss', hp:5200, scale:2.7, spd:1.8, final:1,
     look:{body:[70,90,124],trim:[210,235,255],eye:[255,60,40],faces:3,wings:1,horns:1,eyes:2},
     atk:['fan','ring','mark','homing','wall','summon'], atk2:['spiral','nova','charge','teleport','mark','wall','homing'], cd:1.5, pspd:6.4,
     intro:`"Hello, Lucifer. I have been wearing your future for a very long time. It is cold in here. Would you like it back?"`,
     death:`"Strike, then... and watch whose face it is... that cracks."`},
  lore:[
    {src:'Seraphic Record · Folio IX', t:`There was no rebellion. There was a volunteer. The Record was amended afterward so that the volunteer could never take it back.`},
    {src:'Infernal Charter · Article the Ninth', t:`There is no King of the Pit. There is only the one who consents to be frozen at its heart, so that the Locks will hold.`},
    {src:'A Memory', t:`You remember standing before the Throne and saying: "If someone must be the dark, let it be me." You remember being thanked. You remember being forgotten.`}
  ],
  done:``
}
];

const FINAL_SPEECH = [
  `The frozen one does not die. He sags in the ice like a bell that has finished ringing, and his three faces turn to you: one weeping, one laughing, one simply watching.`,
  `"Now you see it. Nine Locks. Nine circles. One prison. And it was never built to hold the damned in."`,
  `"It holds something out. Or under. Or up. Heaven says I am your pride. Hell says I am your purpose. I say I am only what you become if you stay."`,
  `"I was you, once. Or you will be me. The ice makes it difficult to tell the difference between a memory and a prophecy."`,
  `"The Ninth Lock is in your hand. The throne behind me is empty, and the road above is open. Rule what Heaven threw away, or climb back to the ones who threw you. Choose."`
];

const ENDINGS = [
  {key:'throne', choice:'Take the throne &mdash; become the Lord of Hell', title:'THE LORD OF HELL', text:[
    `You set the Nine Locks into the ice and sit where he sat. The circles feel it at once: every gate, every wind, every river turns a little, the way a field of flowers turns toward the sun.`,
    `The Wardens kneel. The Magistrate unrolls a fresh ledger with your name at the top. The Charter was right, it seems. You were made for this chair. It fits you far too well.`,
    `Far above, the Seraphic Record is amended once more: "He was proud to the end." Below, the Infernal Charter is amended too: "He came home." Both entries are true. Neither of them is the truth.`,
    `You rule well, and justly, and forever. Some nights you wonder whether a ruler of Hell is its king or only its most important prisoner.`,
    `Ages later, a bright young angel falls through the dark, remembering nothing. You watch him land, and you begin, patiently, to wait.`]},
  {key:'heaven', choice:'Leave the Locks &mdash; return to Heaven', title:'THE RETURN', text:[
    `You lay the Nine Locks on the ice beside the frozen one and turn your back on the throne. Behind you, Hell holds its breath.`,
    `The long passage climbs through the centre of the world, up and up, until the dark thins to grey, and the grey to gold, and the stars appear: small, and enormous.`,
    `The gates of Heaven open before you knock. No one stops you. No one welcomes you either. The choirs fall silent, and in the silence you hear a page of the Record being quietly rewritten.`,
    `Some of the faces you pass are glad. Some are afraid. One, you are almost certain, looks relieved that the throne below is empty, and then, a moment later, worried about who will fill it.`,
    `You are home. You do not know if you were forgiven, or only needed. For the first time since the war, you look up, and no one tells you whether you are allowed.`]}
];

const EPILOGUE = `Was it pride? Was it obedience? Was the Fall a crime, or a sacrifice, and who decided which word to write down?`;
