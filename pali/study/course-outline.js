// A language-learning progression. Texts provide examples inside the course;
// choosing a whole discourse remains the separate Sutta Reading route.
export const courseStages=[
 {id:'introduction',title:'Meet Pāli',description:'Meet the language, its transmission and the building blocks you will learn to read.',lessonIds:['pali-background','pali-language-history','pali-transmission','pali-language-map']},
 {id:'sounds',title:'Sounds and spelling',description:'Get comfortable with the written forms used in this course. Skip this stage if you already know them.',lessonIds:['pali-sounds']},
 {id:'sentences',title:'Build a simple sentence',description:'Find the verb, connect the noun forms and read what a negative changes.',lessonIds:['pali-sentence','pali-noun-roles','pali-agreement','pali-negation']},
 {id:'roles',title:'Follow nouns and pronouns',description:'Track who or what a word refers to and how case endings express relationships.',lessonIds:['pali-pronouns','pali-instrumental','pali-genitive']},
 {id:'forms',title:'Read verb forms',description:'Recognise person and tense, then see how an infinitive completes an expression.',lessonIds:['pali-person-tense','pali-infinitives']},
 {id:'joins',title:'Join words and ideas',description:'Unpack sound joins and compounds, follow connectives and keep track of quoted speech.',lessonIds:['pali-sandhi-compounds','pali-connectives','pali-quotation']},
 {id:'reading',title:'Read connected passages',description:'Use these foundations to read the five reflections in AN 5.57.',lessonIds:['an557-aging','an557-illness','an557-death','an557-separation','an557-deeds']},
 {id:'deeper',title:'Read longer sentences',description:'Follow relative and conditional clauses, participles, prior actions and passive constructions.',lessonIds:['pali-relative-clauses','pali-conditionals','pali-participles','pali-absolutives','pali-passive']},
 {id:'independent',title:'Read with greater independence',description:'Combine the tools, compare Pāli with its translation and try a final reading checkpoint.',lessonIds:['pali-clause-workshop','pali-translation-workshop','pali-reading-checkpoint']}
];

export const courseLessonIds=courseStages.flatMap(stage=>stage.lessonIds);
export const stageForLesson=id=>courseStages.find(stage=>stage.lessonIds.includes(id))||null;
