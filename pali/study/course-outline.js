// A language-learning progression. Texts provide examples inside the course;
// choosing a whole discourse remains the separate Sutta Reading route.
export const courseStages=[
 {id:'introduction',title:'Meet Pāli',description:'What this language is, how the texts reached us, and how to approach them.',lessonIds:['pali-background','pali-transmission']},
 {id:'sounds',title:'Sounds and spelling',description:'Get comfortable with the written forms used in this course. Skip this stage if you already know them.',lessonIds:['pali-sounds']},
 {id:'sentences',title:'Build a simple sentence',description:'Find the verb and see how word endings connect the people, actions and places.',lessonIds:['pali-sentence','pali-noun-roles']},
 {id:'forms',title:'Follow the changing forms',description:'Recognise person and tense, then unpack joined words and compounds.',lessonIds:['pali-person-tense','pali-sandhi-compounds']},
 {id:'reading',title:'Read connected passages',description:'Use these foundations to read the five reflections in AN 5.57.',lessonIds:['an557-aging','an557-illness','an557-death','an557-separation','an557-deeds']},
 {id:'deeper',title:'Go deeper into the grammar',description:'Follow relative clauses and participles through longer passages.',lessonIds:['pali-relative-clauses','pali-participles']}
];

export const courseLessonIds=courseStages.flatMap(stage=>stage.lessonIds);
export const stageForLesson=id=>courseStages.find(stage=>stage.lessonIds.includes(id))||null;
