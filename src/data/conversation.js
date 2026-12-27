// LexAscend — data/conversation.js


export const SHADOWING = {
  stress:[
    { w:'pro-CE-dure', raw:'procedure', ipa:'/prəˈsiːdʒə/', note:'Accent sur la 2e syllabe, pas la fin.' },
    { w:'e-XE-cute', raw:'execute', ipa:'/ˈeksɪkjuːt/', note:'En droit : signer un acte / exécuter.' },
    { w:'li-a-BI-li-ty', raw:'liability', ipa:'/ˌlaɪəˈbɪləti/', note:'Fort accent sur BI.' },
    { w:'ar-bi-TRA-tion', raw:'arbitration', ipa:'/ˌɑːbɪˈtreɪʃən/', note:'Accent sur TRA.' },
    { w:'as-SO-ciate', raw:'associate', ipa:'/əˈsəʊʃiət/', note:'Collaborateur en cabinet.' },
    { w:'in-DEM-ni-ty', raw:'indemnity', ipa:'/ɪnˈdemnəti/', note:'Accent sur DEM.' },
    { w:'ju-ris-DIC-tion', raw:'jurisdiction', ipa:'/ˌdʒʊərɪsˈdɪkʃən/', note:'Accent sur DIC.' },
    { w:'PRE-ce-dent', raw:'precedent', ipa:'/ˈpresɪdənt/', note:'Accent sur la 1re syllabe !' },
    { w:'at-TOR-ney', raw:'attorney', ipa:'/əˈtɜːni/', note:'Avocat aux États-Unis.' },
    { w:'CON-sti-tu-tion', raw:'constitution', ipa:'/ˌkɒnstɪˈtjuːʃən/', note:'Accent sur TU.' }
  ],
  ed:[
    { w:'signed (/d/)', raw:'The parties signed the agreement.', ipa:'/saɪnd/', note:'Après son voisé → /d/.' },
    { w:'breached (/t/)', raw:'They breached the warranty.', ipa:'/briːtʃt/', note:'Après son sourd → /t/.' },
    { w:'executed (/ɪd/)', raw:'The deed was executed.', ipa:'/ˈeksɪkjuːtɪd/', note:'Après /t/ ou /d/ → /ɪd/.' },
    { w:'drafted (/ɪd/)', raw:'We drafted the clause.', ipa:'/ˈdrɑːftɪd/', note:'Prononcer la syllabe finale.' },
    { w:'reviewed (/d/)', raw:'Counsel reviewed the lease.', ipa:'/rɪˈvjuːd/', note:'Pas de syllabe en trop.' },
    { w:'filed (/d/)', raw:'We filed the notice.', ipa:'/faɪld/', note:'Pas « fai-led » !' },
    { w:'capped (/t/)', raw:'Damages are capped.', ipa:'/kæpt/', note:'Terminaison sèche /t/.' },
    { w:'resolved (/d/)', raw:'The dispute was resolved.', ipa:'/rɪˈzɒlvd/', note:'Fluide, /d/ doux.' }
  ],
  th:[
    { w:'THerefore /ð/', raw:'Therefore, we recommend approval.', ipa:'/ˈðeəfɔː/', note:'Langue entre les dents, voisé.' },
    { w:'THird party /θ/', raw:'No third party may rely.', ipa:'/θɜːd/', note:'Souffle léger sans vibration.' },
    { w:'auTHority /θ/', raw:'Statutory authority applies.', ipa:'/ɔːˈθɒrəti/', note:'Pas « autority » !' },
    { w:'wiTHout /ð/', raw:'Without prejudice discussions.', ipa:'/wɪˈðaʊt/', note:'Son /ð/ doux.' },
    { w:'Hold Harmless (H)', raw:'Indemnify and hold harmless.', ipa:'/həʊld ˈhɑːmləs/', note:'H clairement expiré.' },
    { w:'Hearing (H)', raw:'The interim hearing starts soon.', ipa:'/ˈhɪərɪŋ/', note:'Bien distinguer hearing / earing.' }
  ],
  phrase:[
    { w:'In summary…', raw:'In summary, our diligence flagged no material regulatory obstacle.', ipa:'BLUF', note:'Pause courte après summary.' },
    { w:'Subject to…', raw:'Subject to your instructions, we will revert by close of business.', ipa:'Hedging', note:'Ton posé et professionnel.' },
    { w:'Cap negotiation', raw:'We cannot accept a ten percent cap given the identified tax exposure.', ipa:'M&A', note:'Accentuer ten et tax.' },
    { w:'Without prejudice', raw:'These discussions are strictly on a without-prejudice basis.', ipa:'Settlement', note:'Rythme régulier.' },
    { w:'Condition precedent', raw:'Landlord consent must be obtained as a condition precedent to completion.', ipa:'CP', note:'Insister sur must et consent.' },
    { w:'Pitch cabinet', raw:'I am a French trainee lawyer specialising in cross-border M&A.', ipa:'Interview', note:'Clair et dynamique.' },
    { w:'Liability carve-out', raw:'Data protection breaches should fall outside the general liability cap.', ipa:'Tech', note:'Bien marquer outside.' },
    { w:'Closing wrap-up', raw:'Thank you for your time — I will circulate the action list shortly.', ipa:'Call', note:'Intonation descendante confiante.' }
  ]
};
