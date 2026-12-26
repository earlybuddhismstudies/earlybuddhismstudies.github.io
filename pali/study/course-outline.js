// A language-learning progression. Texts provide examples inside the course;
// choosing a whole discourse remains the separate Sutta Reading route.
export const courseStages=[
 {id:'sounds',title:'Sounds, spelling and word forms',description:'Start with the written sounds, then see how word forms, endings and small connecting words build meaning.',lessonIds:['pali-sounds','pali-language-map']},
 {id:'sentences',title:'Build a simple sentence',description:'Find the verb, connect the noun forms and read what a negative changes.',lessonIds:['pali-sentence','pali-noun-roles','pali-agreement','pali-negation']},
 {id:'roles',title:'Follow nouns and pronouns',description:'Track who or what a word refers to and how case endings express relationships.',lessonIds:['pali-pronouns','pali-instrumental','pali-genitive']},
 {id:'forms',title:'Read verb forms',description:'Recognise person and tense, then see how an infinitive completes an expression.',lessonIds:['pali-person-tense','pali-infinitives']},
 {id:'joins',title:'Join words and ideas',description:'Unpack sound joins and compounds, follow connectives and keep track of quoted speech.',lessonIds:['pali-sandhi-compounds','pali-connectives','pali-quotation']},
 {id:'reading',title:'Read connected passages',description:'Use these foundations to read the five reflections in AN 5.57.',lessonIds:['an557-aging','an557-illness','an557-death','an557-separation','an557-deeds']},
 {id:'deeper',title:'Read longer sentences',description:'Follow relative and conditional clauses, participles, prior actions and passive constructions.',lessonIds:['pali-relative-clauses','pali-conditionals','pali-participles','pali-absolutives','pali-passive']},
 {id:'independent',title:'Read with greater independence',description:'Combine the tools, compare Pāli with its translation and try a final reading checkpoint.',lessonIds:['pali-clause-workshop','pali-translation-workshop','pali-reading-checkpoint']}
];

export const courseLessonIds=courseStages.flatMap(stage=>stage.lessonIds);
export const stageForLesson=id=>[...courseStages,...intermediateStages,...advancedReadingStages].find(stage=>stage.lessonIds.includes(id))||null;

// The original foundation ordering and IDs remain stable for saved profiles.
export const intermediateStages=[
 {id:'intermediate-forms',title:'Complex verbal and nominal constructions',description:'Read obligation, hypothetical actions, agreement and commands in three new discourses.',lessonIds:['intermediate-reflection','intermediate-thoughts','intermediate-irrealis']},
 {id:'intermediate-clauses',title:'Connected clauses and conditions',description:'Track linked objects, reported training and dependent circumstances.',lessonIds:['intermediate-clause-chain','intermediate-training','intermediate-conditions']},
 {id:'intermediate-reading',title:'From dialogue to independent reading',description:'Read extended advice and apply several constructions to parallel sentences.',lessonIds:['intermediate-discourse','intermediate-independent-reading']}
];
export const intermediateLessonIds=intermediateStages.flatMap(stage=>stage.lessonIds);
export const advancedReadingStages=[
 {id:'advanced-supported',title:'Complete discourses with light support',description:'Read AN 4.170 and SN 12.15 from beginning to end, then analyse and translate each section with optional cues.',lessonIds:['advanced-conjunction','advanced-right-view']},
 {id:'advanced-independent',title:'Independent discourse translation',description:'Work without pre-answer grammatical cues through SN 45.8 and the full prose and verses of AN 5.57.',lessonIds:['advanced-path-analysis','advanced-five-reflections']},
 {id:'advanced-long-prose',title:'Extended prose and prose-to-verse reading',description:'Read the complete MN 20 and SN 36.6, compare recurring structures and tackle longer dependent clauses.',lessonIds:['advanced-thought-prose','advanced-feeling-prose-verse']},
 {id:'advanced-verse',title:'Reading Pāli verse',description:'Learn to read across verse lines in Snp 1.8, then translate all twenty stanzas of Snp 3.8 independently.',lessonIds:['advanced-metta-verse','advanced-salla-verse']}
];
export const advancedReadingLessonIds=advancedReadingStages.flatMap(stage=>stage.lessonIds);
export const courseTracks=[
 {id:'foundation',title:'Foundation course',stages:courseStages,lessonIds:courseLessonIds},
 {id:'intermediate',title:'Intermediate course',stages:intermediateStages,lessonIds:intermediateLessonIds},
 {id:'advanced',title:'Advanced course',stages:advancedReadingStages,lessonIds:advancedReadingLessonIds}
];
export const trackForLesson=id=>courseTracks.find(track=>track.lessonIds.includes(id))||null;
