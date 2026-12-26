// Adaptive grammar transfer tasks: bounded editorial questions based on attested Pāli.
// The quotes were checked against the pinned MS source; no invented sentences.
export const adaptiveSourceRevision="f77b67d6433076bbde3649d0a7c733ca8ed5b49c";
export const adaptiveSourceBlobs={
  "sn45.8": "f114637d34c6054d03c83481be56cb03593be8d5",
  "an4.170": "c3b06ec474353a47f36bd7bae15c33cf0ca8ec26",
  "mn118": "ba7300f59c44e8564ebf2405e18d785e41e49be0",
  "mn140": "3d3e3297377b1944bb72a8c86db5479cc9178753",
  "snp1.8": "d22654036b55daeb62223a312fb254320e29c6dc",
  "an3.65": "23f0f597f2dffc3c0b8362cb8b631e6f8ad4e630",
  "sn12.15": "f62b192efa378ad4d2ef11b4d24d6e1a493efaee",
  "sn36.6": "ef50974de894a35e7ffd542f128da6ba0deed79b",
  "mn18": "086ac27259da3768455d8c793cbc1079ea73c597",
  "mn20": "f423bcb2f52610f3a4a19b81b3329a424c19eb7a",
  "snp3.8": "bf88ce2958a553aa068d4bcd9ee61c646ac9757d",
  "sn22.59": "b9fa2679d0ff4b0e4bda9595c9b40787453269be",
  "mn38": "6e35868d579d45c23e5e95e76aa345f81f69c687",
  "mn61": "dcf6e856d884bfe5e6f1cc10eef423ed3e24a2f3"
};
export const grammarTopics=[
  {
    "id": "roles",
    "title": "Subjects and objects",
    "items": [
      {
        "id": "adapt-roles-1",
        "topic": "roles",
        "ref": "mn140:19.4",
        "quote": "uppajjati sukhā vedanā.",
        "kind": "choice",
        "prompt": "Which expression is the subject of uppajjati?",
        "answer": "sukhā vedanā",
        "choices": [
          "sukhā vedanā",
          "uppajjati",
          "There is no grammatical subject"
        ],
        "stimulus": "uppajjati sukhā vedanā.",
        "note": "The feminine nominative phrase sukhā vedanā is what arises."
      },
      {
        "id": "adapt-roles-2",
        "topic": "roles",
        "ref": "snp1.8:6.1",
        "quote": "Na paro paraṁ nikubbetha,",
        "kind": "choice",
        "prompt": "Which word is the object of nikubbetha?",
        "answer": "paraṁ",
        "choices": [
          "paraṁ",
          "paro",
          "na"
        ],
        "stimulus": "Na paro paraṁ nikubbetha,",
        "note": "Paro is nominative; paraṁ is accusative."
      },
      {
        "id": "adapt-roles-3",
        "topic": "roles",
        "ref": "an4.170:3.3",
        "quote": "maggo sañjāyati.",
        "kind": "type",
        "prompt": "Supply the nominative singular of magga in the clause “the path arises”.",
        "answer": "maggo",
        "stimulus": "[…] sañjāyati.",
        "note": "Maggo is the subject of sañjāyati."
      },
      {
        "id": "adapt-roles-4",
        "topic": "roles",
        "ref": "sn45.8:7.2",
        "quote": "sammāājīvena jīvitaṁ kappeti—",
        "kind": "type",
        "prompt": "Supply the accusative singular of jīvita, the object of kappeti.",
        "answer": "jīvitaṁ",
        "stimulus": "sammāājīvena […] kappeti—",
        "note": "Jīvitaṁ is what is maintained; sammāājīvena expresses means."
      }
    ]
  },
  {
    "id": "agreement",
    "title": "Case, number and gender agreement",
    "items": [
      {
        "id": "adapt-agreement-1",
        "topic": "agreement",
        "ref": "mn118:15.1",
        "quote": "bhāvitā bahulīkatā mahapphalā hoti mahānisaṁsā.",
        "kind": "choice",
        "prompt": "What features do bhāvitā and bahulīkatā share here, referring to ānāpānassati?",
        "answer": "Feminine nominative singular",
        "choices": [
          "Feminine nominative singular",
          "Masculine nominative plural",
          "Neuter accusative singular"
        ],
        "stimulus": "bhāvitā bahulīkatā mahapphalā hoti mahānisaṁsā.",
        "note": "Both participles agree with the feminine singular subject named earlier in the segment."
      },
      {
        "id": "adapt-agreement-2",
        "topic": "agreement",
        "ref": "an3.65:43.2",
        "quote": "cattāro assāsā adhigatā honti.",
        "kind": "choice",
        "prompt": "Why does adhigatā have this form?",
        "answer": "It agrees with the masculine plural assāsā.",
        "choices": [
          "It agrees with the masculine plural assāsā.",
          "It agrees with a feminine singular noun.",
          "It is a finite first-person verb."
        ],
        "stimulus": "cattāro assāsā adhigatā honti.",
        "note": "The assurances are masculine plural; adhigatā agrees with them."
      },
      {
        "id": "adapt-agreement-3",
        "topic": "agreement",
        "ref": "sn22.59:7.1",
        "quote": "sabbaṁ rūpaṁ:",
        "kind": "type",
        "prompt": "Supply the neuter singular form of sabba agreeing with rūpaṁ.",
        "answer": "sabbaṁ",
        "stimulus": "[…] rūpaṁ:",
        "note": "Sabbaṁ agrees with the neuter singular rūpaṁ; its nominative and accusative singular spellings are identical."
      },
      {
        "id": "adapt-agreement-4",
        "topic": "agreement",
        "ref": "mn140:19.4",
        "quote": "uppajjati sukhā vedanā.",
        "kind": "type",
        "prompt": "Supply the feminine nominative singular adjective sukha agreeing with vedanā.",
        "answer": "sukhā",
        "stimulus": "uppajjati […] vedanā.",
        "note": "Sukhā describes the feminine singular subject."
      }
    ]
  },
  {
    "id": "relative",
    "title": "Pronouns and relative clauses",
    "items": [
      {
        "id": "adapt-relative-1",
        "topic": "relative",
        "ref": "mn18:16.1",
        "quote": "yaṁ vedeti taṁ sañjānāti",
        "kind": "choice",
        "prompt": "Which word resumes the object introduced by yaṁ?",
        "answer": "taṁ",
        "choices": [
          "taṁ",
          "vedeti",
          "sañjānāti"
        ],
        "stimulus": "yaṁ vedeti taṁ sañjānāti",
        "note": "The relative yaṁ and correlative taṁ point to the same object."
      },
      {
        "id": "adapt-relative-2",
        "topic": "relative",
        "ref": "sn12.15:2.2",
        "quote": "yā loke natthitā sā na hoti.",
        "kind": "choice",
        "prompt": "What does sā resume?",
        "answer": "natthitā",
        "choices": [
          "natthitā",
          "loke",
          "hoti"
        ],
        "stimulus": "yā loke natthitā sā na hoti.",
        "note": "Sā is feminine nominative singular, resuming natthitā."
      },
      {
        "id": "adapt-relative-3",
        "topic": "relative",
        "ref": "mn20:8.12",
        "quote": "Yaṁ vitakkaṁ ākaṅkhissati taṁ vitakkaṁ vitakkessati,",
        "kind": "type",
        "prompt": "Supply the accusative correlative ta- corresponding to Yaṁ in the second clause.",
        "answer": "taṁ",
        "stimulus": "Yaṁ vitakkaṁ ākaṅkhissati […] vitakkaṁ vitakkessati,",
        "note": "Yaṁ … taṁ links the object of wishing to the object of thinking."
      },
      {
        "id": "adapt-relative-4",
        "topic": "relative",
        "ref": "sn36.6:1.15",
        "quote": "yo dukkhāya vedanāya paṭighānusayo, so anuseti.",
        "kind": "type",
        "prompt": "Supply the masculine nominative singular correlative pronoun resuming yo.",
        "answer": "so",
        "stimulus": "yo dukkhāya vedanāya paṭighānusayo, […] anuseti.",
        "note": "So resumes the subject introduced with yo."
      }
    ]
  },
  {
    "id": "instrumental",
    "title": "Instrumental: means and agent",
    "items": [
      {
        "id": "adapt-instrumental-1",
        "topic": "instrumental",
        "ref": "sn36.6:1.8",
        "quote": "purisaṁ sallena vijjheyya.",
        "kind": "choice",
        "prompt": "Which expression names the instrument of piercing?",
        "answer": "sallena",
        "choices": [
          "sallena",
          "purisaṁ",
          "vijjheyya"
        ],
        "stimulus": "purisaṁ sallena vijjheyya.",
        "note": "The instrumental sallena means with an arrow."
      },
      {
        "id": "adapt-instrumental-2",
        "topic": "instrumental",
        "ref": "sn12.15:2.2",
        "quote": "yathābhūtaṁ sammappaññāya passato",
        "kind": "choice",
        "prompt": "What is the role of sammappaññāya?",
        "answer": "Instrumental: with right discernment",
        "choices": [
          "Instrumental: with right discernment",
          "Accusative object of seeing",
          "Nominative subject of seeing"
        ],
        "stimulus": "yathābhūtaṁ sammappaññāya passato",
        "note": "The instrumental describes the means or manner of seeing."
      },
      {
        "id": "adapt-instrumental-3",
        "topic": "instrumental",
        "ref": "sn45.8:7.2",
        "quote": "sammāājīvena jīvitaṁ kappeti—",
        "kind": "type",
        "prompt": "Supply the instrumental singular of sammāājīva (“by right livelihood”).",
        "answer": "sammāājīvena",
        "stimulus": "[…] jīvitaṁ kappeti—",
        "note": "The ending -ena marks instrumental singular here."
      },
      {
        "id": "adapt-instrumental-4",
        "topic": "instrumental",
        "ref": "snp3.8:18.2",
        "quote": "Vārinā parinibbaye;",
        "kind": "type",
        "prompt": "Supply the instrumental singular of vāri (“with water”).",
        "answer": "Vārinā",
        "stimulus": "[…] parinibbaye;",
        "note": "Water is the means of extinguishing in the comparison."
      }
    ]
  },
  {
    "id": "genitive",
    "title": "Genitive relationships",
    "items": [
      {
        "id": "adapt-genitive-1",
        "topic": "genitive",
        "ref": "sn36.6:1.20",
        "quote": "tāsaṁ vedanānaṁ samudayañca atthaṅgamañca",
        "kind": "choice",
        "prompt": "Which case and number is vedanānaṁ?",
        "answer": "Genitive plural",
        "choices": [
          "Genitive plural",
          "Instrumental singular",
          "Nominative plural"
        ],
        "stimulus": "tāsaṁ vedanānaṁ samudayañca atthaṅgamañca",
        "note": "The origin and fading are related to those feelings."
      },
      {
        "id": "adapt-genitive-2",
        "topic": "genitive",
        "ref": "sn45.8:8.3",
        "quote": "uppannānaṁ pāpakānaṁ akusalānaṁ dhammānaṁ pahānāya",
        "kind": "choice",
        "prompt": "What does the genitive group identify?",
        "answer": "The phenomena to be abandoned",
        "choices": [
          "The phenomena to be abandoned",
          "The agent doing the abandoning",
          "The purpose expressed by pahānāya itself"
        ],
        "stimulus": "uppannānaṁ pāpakānaṁ akusalānaṁ dhammānaṁ pahānāya",
        "note": "The genitives depend on the noun of abandonment, which is dative."
      },
      {
        "id": "adapt-genitive-3",
        "topic": "genitive",
        "ref": "snp3.8:1.2",
        "quote": "maccānaṁ idha jīvitaṁ;",
        "kind": "type",
        "prompt": "Supply the genitive plural of macca (“of mortals”).",
        "answer": "maccānaṁ",
        "stimulus": "[…] idha jīvitaṁ;",
        "note": "The genitive depends on jīvitaṁ."
      },
      {
        "id": "adapt-genitive-4",
        "topic": "genitive",
        "ref": "mn38:3.10",
        "quote": "natthi viññāṇassa sambhavo",
        "kind": "type",
        "prompt": "Supply the genitive singular of viññāṇa (“of consciousness”).",
        "answer": "viññāṇassa",
        "stimulus": "natthi […] sambhavo",
        "note": "The genitive identifies what arises."
      }
    ]
  },
  {
    "id": "oblique",
    "title": "Locative, dative and ablative",
    "items": [
      {
        "id": "adapt-oblique-1",
        "topic": "oblique",
        "ref": "sn45.8:3.2",
        "quote": "dukkhe ñāṇaṁ, dukkhasamudaye ñāṇaṁ,",
        "kind": "choice",
        "prompt": "What case is dukkhe in the first knowledge expression?",
        "answer": "Locative singular",
        "choices": [
          "Locative singular",
          "Dative singular",
          "Instrumental plural"
        ],
        "stimulus": "dukkhe ñāṇaṁ, dukkhasamudaye ñāṇaṁ,",
        "note": "The locative identifies what the knowledge concerns."
      },
      {
        "id": "adapt-oblique-2",
        "topic": "oblique",
        "ref": "mn38:19.3",
        "quote": "imassuppādā idaṁ uppajjati",
        "kind": "choice",
        "prompt": "How does the form uppādā function here?",
        "answer": "Ablative: from arising",
        "choices": [
          "Ablative: from arising",
          "Nominative plural subject",
          "Dative of purpose"
        ],
        "stimulus": "imassuppādā idaṁ uppajjati",
        "note": "The ablative expresses the causal/source relationship."
      },
      {
        "id": "adapt-oblique-3",
        "topic": "oblique",
        "ref": "an3.65:4.3",
        "quote": "ahitāya dukkhāya saṁvattantī",
        "kind": "type",
        "prompt": "Supply the dative singular of ahita (“to harm”).",
        "answer": "ahitāya",
        "stimulus": "[…] dukkhāya saṁvattantī",
        "note": "Both dative expressions indicate the outcome toward which the phenomena lead."
      },
      {
        "id": "adapt-oblique-4",
        "topic": "oblique",
        "ref": "snp1.8:7.3",
        "quote": "Evampi sabbabhūtesu,",
        "kind": "type",
        "prompt": "Supply the locative plural of sabbabhūta (“toward all beings”).",
        "answer": "sabbabhūtesu",
        "stimulus": "Evampi […],",
        "note": "The locative specifies the domain of cultivating the mind in the following line."
      }
    ]
  },
  {
    "id": "finite",
    "title": "Finite verbs: person, number and tense",
    "items": [
      {
        "id": "adapt-finite-1",
        "topic": "finite",
        "ref": "mn118:18.3",
        "quote": "sabbakāyapaṭisaṁvedī assasissāmī",
        "kind": "choice",
        "prompt": "Which description fits assasissāmī?",
        "answer": "First-person singular future",
        "choices": [
          "First-person singular future",
          "Third-person singular present",
          "Second-person plural imperative"
        ],
        "stimulus": "sabbakāyapaṭisaṁvedī assasissāmī",
        "note": "The speaker states a future action within the quoted training."
      },
      {
        "id": "adapt-finite-2",
        "topic": "finite",
        "ref": "mn20:8.12",
        "quote": "Yaṁ vitakkaṁ ākaṅkhissati taṁ vitakkaṁ vitakkessati,",
        "kind": "choice",
        "prompt": "Which tense do these two finite verbs share?",
        "answer": "Future",
        "choices": [
          "Future",
          "Aorist",
          "Present"
        ],
        "stimulus": "Yaṁ vitakkaṁ ākaṅkhissati taṁ vitakkaṁ vitakkessati,",
        "note": "The verbs express what the person will wish for and think."
      },
      {
        "id": "adapt-finite-3",
        "topic": "finite",
        "ref": "mn140:19.5",
        "quote": "‘sukhaṁ vedanaṁ vedayāmī’ti pajānāti.",
        "kind": "type",
        "prompt": "Supply the first-person singular present of vedayati, in the quoted form before ti.",
        "answer": "vedayāmī",
        "stimulus": "‘sukhaṁ vedanaṁ […]’ti pajānāti.",
        "note": "The quoted speaker says “I feel”; pajānāti outside the quotation is third person."
      },
      {
        "id": "adapt-finite-4",
        "topic": "finite",
        "ref": "an4.170:3.5",
        "quote": "saṁyojanāni pahīyanti, anusayā byantīhonti.",
        "kind": "type",
        "prompt": "Supply the attested third-person plural present of byantīhoti (“come to an end”).",
        "answer": "byantīhonti",
        "stimulus": "saṁyojanāni pahīyanti, anusayā […].",
        "note": "The plural subject anusayā agrees with the plural finite verb."
      }
    ]
  },
  {
    "id": "mood",
    "title": "Optatives, commands and conditions",
    "items": [
      {
        "id": "adapt-mood-1",
        "topic": "mood",
        "ref": "sn22.59:4.4",
        "quote": "‘evaṁ me saṅkhārā hontu, evaṁ me saṅkhārā mā ahesun’ti.",
        "kind": "choice",
        "prompt": "What form is hontu?",
        "answer": "Third-person plural imperative",
        "choices": [
          "Third-person plural imperative",
          "First-person singular present",
          "Third-person singular optative"
        ],
        "stimulus": "‘evaṁ me saṅkhārā hontu, evaṁ me saṅkhārā mā ahesun’ti.",
        "note": "The imperative expresses a wish about the plural formations."
      },
      {
        "id": "adapt-mood-2",
        "topic": "mood",
        "ref": "snp3.8:10.4",
        "quote": "Kayirā ce naṁ vicakkhaṇo.",
        "kind": "choice",
        "prompt": "What does ce mark?",
        "answer": "A condition",
        "choices": [
          "A condition",
          "A prohibition",
          "A plural ending"
        ],
        "stimulus": "Kayirā ce naṁ vicakkhaṇo.",
        "note": "Ce marks the hypothetical construction and kayirā is optative."
      },
      {
        "id": "adapt-mood-3",
        "topic": "mood",
        "ref": "mn20:6.4",
        "quote": "puriso sīghaṁ gaccheyya.",
        "kind": "type",
        "prompt": "Supply the third-person singular optative of gacchati (“would walk”).",
        "answer": "gaccheyya",
        "stimulus": "puriso sīghaṁ […].",
        "note": "The optative presents a hypothetical action in the simile."
      },
      {
        "id": "adapt-mood-4",
        "topic": "mood",
        "ref": "an3.65:4.2",
        "quote": "Yadā tumhe, kālāmā, attanāva jāneyyātha:",
        "kind": "type",
        "prompt": "Supply the second-person plural optative of jānāti (“you should know”).",
        "answer": "jāneyyātha",
        "stimulus": "Yadā tumhe, kālāmā, attanāva […]:",
        "note": "The optative addresses the Kālāmas in the plural."
      }
    ]
  },
  {
    "id": "infinitive",
    "title": "Infinitives and their complements",
    "items": [
      {
        "id": "adapt-infinitive-1",
        "topic": "infinitive",
        "ref": "mn18:10.10",
        "quote": "vitthārena atthaṁ vibhajituṁ.",
        "kind": "choice",
        "prompt": "Which form expresses “to explain / analyse”?",
        "answer": "vibhajituṁ",
        "choices": [
          "vibhajituṁ",
          "atthaṁ",
          "vitthārena"
        ],
        "stimulus": "vitthārena atthaṁ vibhajituṁ.",
        "note": "The infinitive is the complement of the earlier pahoti; atthaṁ is its object."
      },
      {
        "id": "adapt-infinitive-2",
        "topic": "infinitive",
        "ref": "sn22.59:6.6",
        "quote": "kallaṁ nu taṁ samanupassituṁ:",
        "kind": "choice",
        "prompt": "What is the grammatical role of samanupassituṁ?",
        "answer": "Infinitive",
        "choices": [
          "Infinitive",
          "Future finite verb",
          "Nominative participle"
        ],
        "stimulus": "kallaṁ nu taṁ samanupassituṁ:",
        "note": "The infinitive completes the expression of appropriateness."
      },
      {
        "id": "adapt-infinitive-3",
        "topic": "infinitive",
        "ref": "mn38:32.5",
        "quote": "brahmacariyaṁ carituṁ.",
        "kind": "type",
        "prompt": "Supply the infinitive of carati (“to live/practise”).",
        "answer": "carituṁ",
        "stimulus": "brahmacariyaṁ […].",
        "note": "Brahmacariyaṁ is the object of the infinitive."
      },
      {
        "id": "adapt-infinitive-4",
        "topic": "infinitive",
        "ref": "mn118:8.9",
        "quote": "dassanāya gantuṁ puṭosenāpi.",
        "kind": "type",
        "prompt": "Supply the infinitive of gacchati (“to go”).",
        "answer": "gantuṁ",
        "stimulus": "dassanāya […] puṭosenāpi.",
        "note": "The purpose expression dassanāya modifies the act of going."
      }
    ]
  },
  {
    "id": "participle",
    "title": "Participles and main clauses",
    "items": [
      {
        "id": "adapt-participle-1",
        "topic": "participle",
        "ref": "mn20:3.1",
        "quote": "yaṁ nimittaṁ manasikaroto uppajjanti pāpakā akusalā vitakkā",
        "kind": "choice",
        "prompt": "Which form describes the circumstance of attending rather than the main finite event?",
        "answer": "manasikaroto",
        "choices": [
          "manasikaroto",
          "uppajjanti",
          "vitakkā"
        ],
        "stimulus": "yaṁ nimittaṁ manasikaroto uppajjanti pāpakā akusalā vitakkā",
        "note": "The genitive participle describes the person attending; uppajjanti has the thoughts as subject."
      },
      {
        "id": "adapt-participle-2",
        "topic": "participle",
        "ref": "sn36.6:1.5",
        "quote": "dukkhāya vedanāya phuṭṭho samāno socati",
        "kind": "choice",
        "prompt": "Which word is the main finite predicate in this excerpt?",
        "answer": "socati",
        "choices": [
          "socati",
          "phuṭṭho",
          "samāno"
        ],
        "stimulus": "dukkhāya vedanāya phuṭṭho samāno socati",
        "note": "The two participles describe the person; socati is the finite verb."
      },
      {
        "id": "adapt-participle-3",
        "topic": "participle",
        "ref": "an4.170:3.3",
        "quote": "vipassanaṁ bhāvayato maggo sañjāyati.",
        "kind": "type",
        "prompt": "Supply the genitive singular present participle of bhāvayati (“while developing”).",
        "answer": "bhāvayato",
        "stimulus": "vipassanaṁ […] maggo sañjāyati.",
        "note": "It describes the practitioner while the path arises."
      },
      {
        "id": "adapt-participle-4",
        "topic": "participle",
        "ref": "mn140:19.5",
        "quote": "So sukhaṁ vedanaṁ vedayamāno",
        "kind": "type",
        "prompt": "Supply the nominative singular present participle of vedayati in the attested middle form (“experiencing”).",
        "answer": "vedayamāno",
        "stimulus": "So sukhaṁ vedanaṁ […]",
        "note": "The participle agrees with so; the main verb is pajānāti later in the segment."
      }
    ]
  },
  {
    "id": "absolutive",
    "title": "Absolutives and dependent actions",
    "items": [
      {
        "id": "adapt-absolutive-1",
        "topic": "absolutive",
        "ref": "sn12.15:3.3",
        "quote": "ubho ante anupagamma majjhena tathāgato dhammaṁ deseti:",
        "kind": "choice",
        "prompt": "Which form expresses the dependent action of not approaching?",
        "answer": "anupagamma",
        "choices": [
          "anupagamma",
          "deseti",
          "majjhena"
        ],
        "stimulus": "ubho ante anupagamma majjhena tathāgato dhammaṁ deseti:",
        "note": "The absolutive is distinct from the main finite deseti."
      },
      {
        "id": "adapt-absolutive-2",
        "topic": "absolutive",
        "ref": "mn20:6.21",
        "quote": "iriyāpathaṁ abhinivajjetvā sukhumaṁ sukhumaṁ iriyāpathaṁ kappeyya.",
        "kind": "choice",
        "prompt": "How does abhinivajjetvā function?",
        "answer": "Absolutive: having avoided",
        "choices": [
          "Absolutive: having avoided",
          "A finite first-person verb",
          "A nominative adjective"
        ],
        "stimulus": "iriyāpathaṁ abhinivajjetvā sukhumaṁ sukhumaṁ iriyāpathaṁ kappeyya.",
        "note": "The action of avoiding precedes the hypothetical act of adopting the subtler posture."
      },
      {
        "id": "adapt-absolutive-3",
        "topic": "absolutive",
        "ref": "sn45.8:7.2",
        "quote": "micchāājīvaṁ pahāya sammāājīvena",
        "kind": "type",
        "prompt": "Supply the absolutive meaning “having abandoned” from pajahati.",
        "answer": "pahāya",
        "stimulus": "micchāājīvaṁ […] sammāājīvena",
        "note": "The absolutive takes micchāājīvaṁ as its object."
      },
      {
        "id": "adapt-absolutive-4",
        "topic": "absolutive",
        "ref": "mn38:32.7",
        "quote": "kesamassuṁ ohāretvā, kāsāyāni vatthāni acchādetvā",
        "kind": "type",
        "prompt": "Supply the absolutive of ohāreti (“having shaved off”).",
        "answer": "ohāretvā",
        "stimulus": "kesamassuṁ […], kāsāyāni vatthāni acchādetvā",
        "note": "The absolutive has kesamassuṁ as its object."
      }
    ]
  },
  {
    "id": "passive",
    "title": "Passive and expressions of obligation",
    "items": [
      {
        "id": "adapt-passive-1",
        "topic": "passive",
        "ref": "mn61:9.1",
        "quote": "tadeva te kāyakammaṁ paccavekkhitabbaṁ:",
        "kind": "choice",
        "prompt": "What does paccavekkhitabbaṁ express?",
        "answer": "Obligation: to be reviewed",
        "choices": [
          "Obligation: to be reviewed",
          "A future prediction",
          "A first-person past action"
        ],
        "stimulus": "tadeva te kāyakammaṁ paccavekkhitabbaṁ:",
        "note": "The gerundive agrees with the action that is to be reviewed."
      },
      {
        "id": "adapt-passive-2",
        "topic": "passive",
        "ref": "an4.170:3.5",
        "quote": "saṁyojanāni pahīyanti, anusayā byantīhonti.",
        "kind": "choice",
        "prompt": "What is the grammatical voice and number of pahīyanti?",
        "answer": "Passive plural",
        "choices": [
          "Passive plural",
          "Active singular",
          "First-person plural future"
        ],
        "stimulus": "saṁyojanāni pahīyanti, anusayā byantīhonti.",
        "note": "The fetters are the things abandoned."
      },
      {
        "id": "adapt-passive-3",
        "topic": "passive",
        "ref": "mn20:2.1",
        "quote": "pañca nimittāni kālena kālaṁ manasi kātabbāni.",
        "kind": "type",
        "prompt": "Supply the neuter plural gerundive of karoti (“to be done”).",
        "answer": "kātabbāni",
        "stimulus": "pañca nimittāni kālena kālaṁ manasi […].",
        "note": "The gerundive expresses obligation and agrees with nimittāni."
      },
      {
        "id": "adapt-passive-4",
        "topic": "passive",
        "ref": "mn118:15.1",
        "quote": "bhāvitā bahulīkatā mahapphalā hoti",
        "kind": "type",
        "prompt": "Supply the attested feminine participle of bhāveti (“developed”).",
        "answer": "bhāvitā",
        "stimulus": "[…] bahulīkatā mahapphalā hoti",
        "note": "The past participle agrees with ānāpānassati, the subject at the start of the segment."
      }
    ]
  },
  {
    "id": "negation",
    "title": "Negation and its scope",
    "items": [
      {
        "id": "adapt-negation-1",
        "topic": "negation",
        "ref": "sn22.59:7.1",
        "quote": "‘netaṁ mama, nesohamasmi, na meso attā’ti",
        "kind": "choice",
        "prompt": "Which reading preserves the repeated negation?",
        "answer": "All three expressions are negated.",
        "choices": [
          "All three expressions are negated.",
          "Only the final expression is negated.",
          "The first two negatives cancel each other."
        ],
        "stimulus": "‘netaṁ mama, nesohamasmi, na meso attā’ti",
        "note": "The negatives belong separately to each expression, including joined forms."
      },
      {
        "id": "adapt-negation-2",
        "topic": "negation",
        "ref": "sn36.6:2.1",
        "quote": "na socati, na kilamati, na paridevati,",
        "kind": "choice",
        "prompt": "What does each na negate?",
        "answer": "Its following finite verb",
        "choices": [
          "Its following finite verb",
          "The earlier subject only",
          "The preceding verb"
        ],
        "stimulus": "na socati, na kilamati, na paridevati,",
        "note": "The separate predicates are each negated."
      },
      {
        "id": "adapt-negation-3",
        "topic": "negation",
        "ref": "mn38:22.3",
        "quote": "imasmiṁ asati idaṁ na hoti,",
        "kind": "type",
        "prompt": "Supply the negative particle denying hoti.",
        "answer": "na",
        "stimulus": "imasmiṁ asati idaṁ […] hoti,",
        "note": "Na negates the predicate hoti."
      },
      {
        "id": "adapt-negation-4",
        "topic": "negation",
        "ref": "an3.65:44.1",
        "quote": "Sace kho pana natthi paro loko,",
        "kind": "type",
        "prompt": "Supply the joined negative of atthi in this condition (“there is not”).",
        "answer": "natthi",
        "stimulus": "Sace kho pana […] paro loko,",
        "note": "Natthi is the negated existential predicate."
      }
    ]
  },
  {
    "id": "sandhi",
    "title": "Joined forms and compounds",
    "items": [
      {
        "id": "adapt-sandhi-1",
        "topic": "sandhi",
        "ref": "snp3.8:3.1",
        "quote": "Phalānamiva pakkānaṁ,",
        "kind": "choice",
        "prompt": "Which comparison particle is joined to phalānaṁ?",
        "answer": "iva",
        "choices": [
          "iva",
          "ce",
          "vā"
        ],
        "stimulus": "Phalānamiva pakkānaṁ,",
        "note": "Iva marks the comparison with fruit; the nominal component is genitive plural."
      },
      {
        "id": "adapt-sandhi-2",
        "topic": "sandhi",
        "ref": "mn38:19.3",
        "quote": "imassuppādā idaṁ uppajjati",
        "kind": "choice",
        "prompt": "Which words underlie imassuppādā?",
        "answer": "imassa + uppādā",
        "choices": [
          "imassa + uppādā",
          "imasmiṁ + sati",
          "idaṁ + uppajjati"
        ],
        "stimulus": "imassuppādā idaṁ uppajjati",
        "note": "The genitive imassa joins with the ablative uppādā."
      },
      {
        "id": "adapt-sandhi-3",
        "topic": "sandhi",
        "ref": "sn22.59:7.1",
        "quote": "‘netaṁ mama, nesohamasmi, na meso attā’ti",
        "kind": "type",
        "prompt": "Supply the joined source spelling of na + etaṁ.",
        "answer": "netaṁ",
        "stimulus": "‘[…] mama, nesohamasmi, na meso attā’ti",
        "note": "The initial vowels join in the attested negative expression."
      },
      {
        "id": "adapt-sandhi-4",
        "topic": "sandhi",
        "ref": "mn20:6.7",
        "quote": "Yannūnāhaṁ saṇikaṁ gaccheyyan’ti.",
        "kind": "type",
        "prompt": "Supply the attested joined opening corresponding to yaṁ nūna ahaṁ.",
        "answer": "Yannūnāhaṁ",
        "stimulus": "[…] saṇikaṁ gaccheyyan’ti.",
        "note": "The joined form introduces the contemplated action."
      }
    ]
  },
  {
    "id": "connective",
    "title": "Connectives and quoted clauses",
    "items": [
      {
        "id": "adapt-connective-1",
        "topic": "connective",
        "ref": "an3.65:19.1",
        "quote": "“Sāvajjā vā anavajjā vā”ti?",
        "kind": "choice",
        "prompt": "What do the two vā mark?",
        "answer": "Alternatives",
        "choices": [
          "Alternatives",
          "A temporal sequence",
          "An instrumental phrase"
        ],
        "stimulus": "“Sāvajjā vā anavajjā vā”ti?",
        "note": "The question offers blameworthy or blameless as alternatives."
      },
      {
        "id": "adapt-connective-2",
        "topic": "connective",
        "ref": "snp1.8:3.1",
        "quote": "Na ca khuddamācare kiñci,",
        "kind": "choice",
        "prompt": "What does ca contribute here?",
        "answer": "Coordination with the surrounding material",
        "choices": [
          "Coordination with the surrounding material",
          "Negation by itself",
          "A condition"
        ],
        "stimulus": "Na ca khuddamācare kiñci,",
        "note": "Na is negative, while ca connects this instruction with the preceding ones."
      },
      {
        "id": "adapt-connective-3",
        "topic": "connective",
        "ref": "mn118:18.3",
        "quote": "‘sabbakāyapaṭisaṁvedī assasissāmī’ti sikkhati",
        "kind": "type",
        "prompt": "Supply the reporting marker immediately after the closing quotation before sikkhati.",
        "answer": "ti",
        "stimulus": "‘sabbakāyapaṭisaṁvedī assasissāmī’[…] sikkhati",
        "note": "Ti marks the boundary of the quoted training."
      },
      {
        "id": "adapt-connective-4",
        "topic": "connective",
        "ref": "mn38:32.7",
        "quote": "appaṁ vā bhogakkhandhaṁ pahāya, mahantaṁ vā bhogakkhandhaṁ pahāya",
        "kind": "type",
        "prompt": "Supply the particle marking each alternative in this passage.",
        "answer": "vā",
        "stimulus": "appaṁ […] bhogakkhandhaṁ pahāya, mahantaṁ […] bhogakkhandhaṁ pahāya",
        "note": "Repeated vā marks alternatives, not conjunction requiring both."
      }
    ]
  }
];
export const grammarTasks=grammarTopics.flatMap(t=>t.items);
