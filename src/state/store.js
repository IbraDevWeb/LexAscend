// LexAscend — state/store.js
import { DICTATIONS } from "../data/dictations.js";
import { MATCH_SETS } from "../data/exercises.js";
import { createFreshProfile } from "./profile.js";
import { isoWeekKey } from "../utils/format.js";

// État mutable partagé : la sauvegarde ne sérialise que les champs métier.
// Garder les références d’objets et les clés de stockage compatibles avec la V1.
export const appState = {};

// Audio des récompenses
appState.audioCtxChime = null;

// Préférences visuelles et cloud
appState.visualMode = 'photo';

appState.lbCurrent = null;

appState.lbMode = 'photo';

appState.db = null;

appState.auth = null;

appState.userId = 'local-user';

appState.cloudReady = false;

// Navigation et entraînement
appState.currentView = 'dashboard';

appState.exIdx = 0;

appState.rlIdx = 0;

appState.rlMode = 'short';

appState.rlLongIdx = 0;

appState.rlLongFound = new Set();

appState.upgIdx = 0;

appState.blufIdx = 0;

appState.fndCat = 'ALL';

appState.fndIdx = 0;

appState.englishOpenId = null;
appState.libraryOpenId = null;
appState.moocOpenId = null;
appState.cultureOpenId = null;
appState.commercialOpenId = null;

appState.artIdx = 0;

appState.cultTab = 'essays';

// Fiches de révision
appState.fcDeck = 'ALL';

appState.fcIdx = 0;

appState.fcFlipped = false;

appState.fcReverse = false;

appState.fcOrder = [];

// Dictées
appState.dictActiveId = DICTATIONS[0].id;

appState.dictAudio = null;

appState.dictSpeed = 1;

appState.dictLastText = '';

appState.dictProgressTimer = null;

// Association de notions, examen et minuteurs
appState.matchSelEn = null;

appState.matchMatched = new Set();

appState.matchTimer = null;

appState.matchSec = 0;

appState.matchCur = MATCH_SETS[0];

appState.mockState = null;

appState.mockTimer = null;

appState.chronoTimer = null;

appState.chronoLeft = 60;

appState.chronoScore = 0;

appState.chronoPool = [];

appState.chronoIdx = 0;

appState.sesTimer = null;

appState.sesRemain = 1500;

appState.sesTotal = 1500;

appState.sesRunning = false;

// Oral, chat, diagnostic et jeu de rôle
appState.liveActive = false;

appState.liveSessionId = 0;

appState.liveAbort = null;

appState.liveHist = [];

appState.liveRec = null;

appState.liveStream = null;

appState.liveChunks = [];

appState.liveRecording = false;

appState.liveAudioCtx = null;

appState.liveSilenceTimer = null;

appState.liveCancelMic = false;

appState.chatHist = [];

appState.chatRec = null;

appState.chatStream = null;

appState.chatChunks = [];

appState.chatCanceled = false;

appState.guidedState = null;

appState.diagState = null;

appState.errDrillState = null;

appState.partnerState = null;

appState.partnerTimer = null;

appState.partnerRec = null;

appState.partnerStream = null;

appState.partnerChunks = [];

appState.partnerCanceled = false;

appState.shadowCat = 'stress';

appState.shadowIdx = 0;

appState.shadowRec = null;

appState.shadowStream = null;

appState.shadowChunks = [];

appState.shadowRecording = false;

// Binôme, duels et négociation
appState.lbTab = 'overview';

appState.duelState = null;

appState.duelTimer = null;

appState.negoIdx = 0;

appState.negoRole = 'A';

// Lecture continue
appState.podQueue = [];

appState.podIdx = 0;

appState.podPlaying = false;

appState.podSpeed = 1;

appState.podAudio = null;

appState.podActive = false;

appState.podChunkIdx = 0;

appState.podChunks = [];

appState.podPreloadKey = '';

// Activité et cache audio
appState.lastActivityTs = Date.now();

appState.ttsCache = new Map();

appState.ttsSeqId = 0;

appState.activeTTSAudio = null;

// Contenus personnalisés
appState.customMoocs = [];

appState.customArticles = [];

appState.customExercises = [];

appState.customRedlines = [];

appState.customFlashcards = [];

appState.customDictations = [];

// Activité et profil de démonstration
appState.activities = [{ userName:'Camille (Binôme)', text:'a validé le Mini-MOOC US Labor & Employment Law.', ts:Date.now() - 3600000 }];

appState.profile = createFreshProfile();

appState.allProfiles = [
      appState.profile,
      Object.assign(createFreshProfile('demo-partner'), { name:'Camille (Binôme)', initials:'CB', firm:'Freshfields', xp:2350, streak:5, attempted:32, correct:25, stats:{ vocab:420, grammar:380, oral:300, mooc:500, culture:350, writing:400 }, moocDone:{ 'us-labor':true, 'uk-labor':true }, dictBest:{ d1:82, d2:78 }, weekly:{ week:isoWeekKey(), xp:210, qcm:12, dict:2, mooc:1, claimed:{} } })
    ];

// Ressources externes et installation PWA
appState.ttsDbPromise = null;

appState.pwaDeferredPrompt = null;
