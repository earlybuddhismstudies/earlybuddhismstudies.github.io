import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {indexData,related,initialState,filterOptions} from '../assets/dhamma-knowledge-map.mjs';
const data=JSON.parse(await readFile(new URL('../assets/dhamma-knowledge-map.json',import.meta.url)));
const index=indexData(data);
assert.equal(initialState(index,'').concept,'pamojja');
assert.deepEqual(new Set(related(index,'pamojja').map(e=>e.id)),new Set(['avippa-pamojja','nivarana-pamojja','anussati-pamojja','pamojja-piti','saddha-pamojja']));
assert.deepEqual(related(index,'pamojja','ethics').map(e=>e.id),['avippa-pamojja','pamojja-piti']);
assert.equal(related(index,'panna','wisdom')[0].type,'reciprocal');
assert.equal(related(index,'samadhi','hindrances').find(e=>e.to==='jhana').type,'continuation');
assert.equal(related(index,'samadhi','immeasurables').find(e=>e.to==='brahmavihara').type,'continuation');
assert.deepEqual(initialState(index,'?concept=panna&route=wisdom&edge=sila-panna'),{concept:'panna',route:'wisdom',edge:'sila-panna'});
assert.equal(initialState(index,'?concept=unknown').concept,'pamojja');
assert.equal(initialState(index,'?concept=panna&route=ethics').concept,'sila');
assert.equal(initialState(index,'?concept=sila&route=ethics&edge=sila-panna').edge,'sila-avippa');
assert.throws(()=>indexData({...data,edges:[...data.edges,{...data.edges[0]}]}),/Invalid map IDs/);
assert.throws(()=>indexData({...data,edges:data.edges.filter(e=>e.id!=='sila-avippa')}),/Invalid map formulation/);
assert.equal(index.routes.get('ethics-full').nodes.length,10);
assert.ok(index.routes.get('ethics-full').nodes.includes('nibbidaviraga'));
assert.ok(!index.routes.get('ethics-full').nodes.includes('nibbida'));
assert.equal(index.routes.get('ethics-an11').nodes.length,11);
assert.ok(!index.routes.get('ethics-an11').nodes.includes('vimutti'));
assert.deepEqual(related(index,'viraga','ethics-ma43').map(e=>e.id),['nibbida-viraga','viraga-vimutti']);
assert.equal(index.routes.get('ethics-ma43').nodes.length,12);
assert.equal(index.routes.get('supporting-conditions').nodes.length,23);
assert.ok(!index.routes.get('supporting-conditions').nodes.includes('jaramarana'));
assert.deepEqual(related(index,'dukkha','supporting-conditions').map(e=>e.id),['jati-dukkha','dukkha-saddha']);
assert.deepEqual(initialState(index,'?route=ethics-ma43&concept=viraga&edge=viraga-vimutti'),{route:'ethics-ma43',concept:'viraga',edge:'viraga-vimutti'});
assert.equal(index.routes.get('path-supports').nodes.length,8);
assert.equal(related(index,'sammasamadhi','path-supports').length,7);
assert.equal(related(index,'sammasamadhi','path-supports-ma189').length,7);
assert.equal(related(index,'sammasamadhi','path-supports-sn4528').length,7);
assert.equal(related(index,'atthangikamagga','eightfold-path').length,8);
assert.equal(related(index,'sammavaca','path-cooperation').length,3);
assert.equal(related(index,'sammavaca','path-cooperation-ma189').length,3);
assert.deepEqual(related(index,'sammavayama','path-groups-mn44').map(e=>e.to),['samadhi']);
assert.deepEqual(related(index,'sammavayama','path-groups-ma210').map(e=>e.to),['panna']);
assert.deepEqual(index.routes.get('path-progression-mn117').nodes.slice(-2),['sammannana','sammavimutti']);
assert.deepEqual(index.routes.get('path-progression-ma189').nodes.slice(-2),['sammavimutti','sammannana']);
assert.equal(related(index,'sammasati','right-mindfulness-definition')[0].to,'satipatthana');
assert.equal(related(index,'samadhi','collectedness-cultivation-mn44').length,2);
assert.deepEqual(related(index,'sammavayama','path-groups-up1-005').map(e=>e.to),['panna']);
assert.equal(related(index,'sammasamadhi','path-supports-up6-080').length,7);
assert.deepEqual(index.routes.get('path-release-up6-080').nodes,['sammasamadhi','sammavimutti','sammannana']);
assert.equal(index.sources.get('up1-005-groups').ref,'D 4094 ju 7b3–7');
assert.deepEqual(index.routes.get('restraint-to-liberation-sn466').nodes,['indriyasamvara','sucarita','satipatthana','bojjhanga','vijjavimutti']);
assert.deepEqual(index.routes.get('restraint-to-liberation-sa281').nodes,index.routes.get('restraint-to-liberation-sn466').nodes);
assert.equal(index.routes.get('nourishment-liberation-an1061').nodes.length,10);
for(const source of ['ma51','ma52','ma53']) {
  assert.equal(index.routes.get('nourishment-liberation-'+source).nodes.length,11);
  assert.equal(index.routes.get('nourishment-liberation-'+source).nodes[0],'good-persons-ma');
}
assert.equal(index.routes.get('awakening-factors-sa281').nodes[0],'satipatthana');
assert.equal(related(index,'bojjhanga','seven-awakening-factors-sn4651').length,7);
for(const source of ['sn4653','sa714']) {
  const energized=related(index,'lina-citta','adaptive-lina-citta-'+source);
  const calmed=related(index,'uddhata-citta','adaptive-uddhata-citta-'+source);
  assert.deepEqual(new Set(energized.map(e=>e.to)),new Set(['dhammavicaya','viriya','piti','sati']));
  assert.deepEqual(new Set(calmed.map(e=>e.to)),new Set(['passaddhi','samadhi','upekkha','sati']));
  assert.ok([...energized,...calmed].every(e=>e.type==='practice'));
}
assert.equal(related(index,'yonisomanasikara','food-awakening-sn4651').length,7);
assert.equal(related(index,'sa715-attention','food-awakening-sa715').length,7);
assert.equal(related(index,'jhana','food-awakening-sa715')[0].to,'samadhi');
assert.equal(related(index,'satipatthana','food-awakening-sa715')[0].to,'sati');
assert.equal(related(index,'sammavayama','food-awakening-sa715')[0].to,'viriya');
assert.equal(related(index,'dhammavicaya','ethical-awakening-sa713').length,2);
assert.equal(related(index,'viriya','ethical-awakening-sa713').length,2);
// Individually documented ethical directions and divergent witness formulations.
assert.equal(index.routes.get('perception-intention-mn78').nodes.length,20);
assert.equal(index.routes.get('perception-intention-ma179').nodes.length,20);
for(const [id,q] of [['kama','akusala'],['byapada','akusala'],['vihimsa','akusala'],['nekkhamma','kusala'],['abyapada','kusala'],['avihimsa','kusala']]){
  assert.ok(related(index,id+'-sanna','perception-pairs-'+q).some(e=>e.to===id+'-sankappa'&&e.type==='conditional'));
}
assert.ok(related(index,'chanda','motivation-conduct-sn1412').some(e=>e.from==='sankappa'));
assert.ok(!related(index,'chanda','motivation-conduct-sn1412').some(e=>e.to==='sa458-thought'));
assert.ok(related(index,'chanda','motivation-conduct-sa458').some(e=>e.to==='sa458-thought'));
assert.ok(!related(index,'chanda','motivation-conduct-sa458').some(e=>e.from==='sankappa'));
assert.ok(related(index,'vitakka','motivation-conduct-sn1412').some(e=>e.to==='sankappa'&&e.type==='continuation'));
assert.equal(related(index,'jhana','four-jhanas-sn458').length,4);
assert.ok(related(index,'kusala-sankappa','intention-cessation-mn78').some(e=>e.to==='second-jhana'&&e.type==='cessation-at'));
assert.ok(!related(index,'kusala-sankappa','intention-cessation-mn78').some(e=>e.to==='fourth-jhana'));
assert.ok(related(index,'kusala-sankappa','intention-cessation-ma179').some(e=>e.to==='fourth-jhana'&&e.type==='cessation-at'));
assert.ok(!related(index,'kusala-sankappa','intention-cessation-ma179').some(e=>e.to==='second-jhana'));
assert.equal(related(index,'akusala-vitakka','harmful-thoughts-sn2280').length,2);
assert.equal(related(index,'akusala-sanna','harmful-perceptions-thoughts-sa272').length,3);
assert.ok(filterOptions(index,'sanna').concepts.includes('sanna'));
assert.deepEqual(filterOptions(index,'saññā').concepts,filterOptions(index,'sanna').concepts);
assert.ok(filterOptions(index,'MN78').routes.includes('intention-cessation-mn78'));
assert.ok(filterOptions(index,'ma179').routes.includes('intention-cessation-ma179'));
assert.ok(filterOptions(index,'second jhana','intention-cessation-mn78').concepts.includes('second-jhana'));
assert.ok(!filterOptions(index,'fourth jhana','intention-cessation-mn78').concepts.includes('fourth-jhana'));
assert.deepEqual(filterOptions(index,'qzx-no-matches'),{routes:[],concepts:[]});
// The aggregates: qualifications, witness-specific conditions and distinct relation types.
assert.equal(related(index,'khandha','sn2248-aggregates').length,6);
assert.equal(related(index,'upadanakkhandha','sa55-aggregates').length,6);
assert.equal(related(index,'rupa','sn2256-arise-form')[0].from,'ahara');
assert.equal(related(index,'rupa','sa42-arise-form')[0].from,'rupa-delight');
assert.equal(related(index,'rupa','mn109-designation-mahabhuta')[0].type,'designation');
assert.equal(index.routes.get('sa42-cease-contact').mode,'cessation');
assert.equal(index.routes.get('sa42-cease-contact').kind,'network');
assert.equal(related(index,'phassa','sa42-cease-contact').length,3);
assert.ok(related(index,'phassa','sa42-cease-contact').every(e=>e.type==='cessation'));
assert.ok(!index.routes.has('sa41-cease-contact'));
assert.ok(related(index,'asmi-residue','sn2289-residue').some(e=>e.type==='distinction'));
assert.ok(related(index,'asmi-residue','sa103-residue').some(e=>e.type==='cessation-at'));
assert.ok(related(index,'khandha','sn2257-three-aspects').some(e=>e.to==='nissarana'));
assert.ok(filterOptions(index,'khandha').concepts.includes('khandha'));
assert.ok(filterOptions(index,'SN22.89').routes.includes('sn2289-residue'));
console.log('Knowledge map model checks passed');

// Six senses: compare the explicit joint encounter with the shorter Chinese classification.
assert.equal(related(index,'eye-phassa','mn148-eye-encounter').filter(e=>e.type==='convergence').length,3);
assert.equal(related(index,'eye-phassa','sa304-eye-encounter').filter(e=>e.type==='convergence').length,0);
assert.ok(index.routes.get('mn149-four-tasks').nodes.includes('upadanakkhandha'));
assert.ok(index.routes.get('sa305-four-tasks').nodes.includes('namarupa'));
assert.ok(index.routes.get('up-mn149-four-tasks').nodes.includes('namarupa'));
assert.ok(index.routes.get('ma115-senses-cognition').nodes.includes('ma115-discrimination'));
assert.ok(!index.routes.get('ma115-senses-cognition').nodes.includes('papanca'));
assert.ok(index.routes.get('d290-senses-living-release').nodes.includes('living-six-bases'));
assert.ok(index.routes.get('mn148-sense-nonappropriation').nodes.includes('sakkaya'));

// Eighteen elements: no duplicate concepts and witness-specific formulations.
for (const src of ['mn115-dhatu','ma181-dhatu','t776-dhatu','d297-dhatu','up1032-dhatu','t1537-dhatu','sn141-dhatu','sa451-dhatu','arv3-dhatu','sn412-dhatu','sa569-dhatu']) assert.equal(related(index,'eighteen-dhatu',src+'-eighteen').length,18);
assert.ok(filterOptions(index,'cakkhudhātu','all').concepts.includes('eye-base'));
assert.equal(index.routes.get('mn115-dhatu-wise-skills').nodes.length,5);
assert.ok(index.routes.get('up1032-dhatu-wise-skills').nodes.includes('aggregate-skill'));
assert.ok(index.routes.get('t1537-dhatu-wise-skills').nodes.includes('khandha'));
assert.ok(index.routes.get('sa454-dhatu-motivation').nodes.includes('vedana'));
assert.ok(!index.routes.get('sa455-dhatu-motivation').nodes.includes('vedana'));
assert.ok(index.routes.get('sn149-dhatu-motivation').nodes.includes('external-contact'));
assert.ok(!index.routes.get('sn147-dhatu-motivation').nodes.includes('external-contact'));
assert.equal(related(index,'eye-phassa','sa460-eye-convergence').filter(e=>e.type==='convergence').length,3);

// Six-element witness specificity.
for(const s of ['mn140','ma162','up1041','t511']) assert.equal(related(index,'six-constitutional-dhatu',s+'-six-elements').length,6);
assert.ok(index.routes.get('t511-six-elements').nodes.includes('t511-mind-element'));
assert.ok(!index.routes.get('t511-six-elements').nodes.includes('consciousness-dhatu'));
assert.ok(index.routes.get('ma162-consciousness-feeling').nodes.includes('mental-pleasure-feeling'));
assert.ok(index.routes.get('up1041-consciousness-feeling').nodes.includes('mental-distress-feeling'));
assert.ok(!index.routes.get('mn140-consciousness-feeling').nodes.includes('mental-pleasure-feeling'));
assert.ok(index.routes.get('mn140-equanimity').nodes.includes('no-clinging'));
assert.ok(index.routes.get('ma162-equanimity').nodes.includes('anicca'));
assert.ok(!index.routes.get('up1041-equanimity').nodes.includes('nonconstruction-bhava'));
assert.ok(index.routes.get('up1041-conceiving').nodes.includes('tanha'));
assert.ok(index.routes.get('mn10-dhatu-body').nodes.includes('mahabhuta'));
assert.ok(index.routes.get('ma98-dhatu-body').nodes.includes('six-constitutional-dhatu'));
assert.ok(filterOptions(index,'kroppskontemplation').concepts.includes('body-contemplation'));

// Four truths: content, distinct tasks, three turnings, and conditional inquiry.
for(const s of ['sn5611','sa379-truths','t110-truths']){
 const r=index.routes.get(s+'-four-tasks');
 assert.ok(r.nodes.includes('task-parinna')&&r.nodes.includes('task-pahana')&&r.nodes.includes('task-sacchikiriya')&&r.nodes.includes('task-bhavana'));
 assert.equal(related(index,'four-noble-truths',r.id).filter(e=>e.type==='membership').length,4);
 assert.equal(related(index,'truth-dukkha',r.id).filter(e=>e.type==='practice')[0].to,'task-parinna');
 assert.equal(related(index,'truth-origin',r.id).filter(e=>e.type==='practice')[0].to,'task-pahana');
}
assert.ok(!index.routes.has('t109-truths-four-tasks'));
assert.ok(index.routes.get('t109-truths-truth-definitions').nodes.includes('tanha-three-spheres'));
assert.ok(!index.routes.get('t109-truths-truth-definitions').nodes.includes('tanha-three-pali'));
assert.ok(index.routes.get('mn141-truths-truth-definitions').nodes.includes('tanha-three-pali'));
for(const s of ['ma31-truths','t32-truths'])assert.equal(related(index,'truths-contemplation',s+'-path-perspective').filter(e=>e.type==='practice').length,8);
assert.ok(!index.routes.has('mn141-truths-path-perspective'));
for(const s of ['sn1233-truths','sa356-truths']){
 const r=index.routes.get(s+'-fourfold-knowledge');
 assert.equal(related(index,'fourfold-knowledge',r.id).filter(e=>e.type==='object').length,11);
 assert.ok(!r.nodes.includes('avijja'));
}
assert.ok(index.routes.get('sn1233-truths-fourfold-knowledge').nodes.includes('atthangikamagga'));
assert.ok(!index.routes.get('sa356-truths-fourfold-knowledge').nodes.includes('atthangikamagga'));
assert.ok(index.routes.get('t110-truths-three-turnings').nodes.includes('yonisomanasikara'));
assert.ok(!index.routes.get('sn5611-three-turnings').nodes.includes('yonisomanasikara'));
assert.ok(index.routes.get('sa2254-truths-physician-comparison').nodes.includes('eighteen-dhatu'));
assert.ok(filterOptions(index,'pariññā').concepts.includes('task-parinna'));

// First sermon and conditionality: retain the distinct witness routes.
for (const s of ['dg-first-sermon','msv-first-sermon','t1450-first-sermon','d1-first-sermon']) assert.ok(index.routes.get(s+'-path-all-truths').nodes.includes('atthangikamagga'));
assert.ok(index.routes.get('t1450-first-sermon-effort').nodes.includes('viriya'));
assert.ok(!index.routes.get('d1-first-sermon-attention').nodes.includes('viriya'));
assert.ok(!index.routes.get('sn1265-city-cessation').nodes.includes('avijja'));
assert.ok(index.routes.get('sa287-city-cessation').nodes.includes('avijja'));
assert.ok(index.routes.get('sf154-city-cessation').nodes.includes('avijja'));
assert.ok(index.routes.get('sn1238-establishment').nodes.includes('latent-tendency'));

  
// Ancient-city and related Vipassī witnesses: do not flatten differences.
for(const s of ['t713-city','t715-city','dn14-conditionality','sf6-city-edition']) assert.ok(index.routeEdges.get(s+'-arising').has('vinnana-namarupa-reciprocal'));
for(const s of ['t714-city','ea384-city','da1-conditionality','t3-conditionality']) assert.ok(!index.routeEdges.get(s+'-arising').has('vinnana-namarupa-reciprocal'));
for(const s of ['t713-city','t714-city','t715-city','ea384-city','da1-conditionality','t3-conditionality','sf6-city-edition']) assert.ok(index.routes.get(s+'-cessation').nodes.includes('avijja'));
assert.ok(index.routeEdges.get('dn14-conditionality-cessation').has('city-reciprocal-cessation'));
assert.ok(!index.routes.get('dn14-conditionality-cessation').nodes.includes('avijja'));
assert.equal(related(index,'fourfold-knowledge','t713-city-fourfold-knowledge').filter(e=>e.type==='object').length,12);
assert.equal(related(index,'fourfold-knowledge','ea384-city-fourfold-knowledge').filter(e=>e.type==='object').length,11);
assert.ok(index.routes.get('ea384-city-fourfold-knowledge').nodes.includes('avijja'));
assert.ok(!index.routes.get('ea384-city-fourfold-knowledge').nodes.includes('jaramarana'));
assert.ok(!index.routes.get('t714-city-fourfold-knowledge').nodes.includes('avijja'));
assert.ok(index.routeEdges.get('t715-city-formations-clause').has('t715-vinnana-formations'));
assert.ok(index.routeEdges.get('t715-city-concluding-cessation').has('t715-formations-ignorance-cessation'));
for(const s of ['t715-city','t3-conditionality']) assert.ok(index.routeEdges.get(s+'-collected-inquiry').has('collected-conditional-inquiry'));
assert.ok(!index.routes.has('dn14-conditionality-collected-inquiry'));
assert.equal(index.routes.get('sn12reeds-disengagement').edges.filter(e=>e.startsWith('conditional-disengagement-')&&e!=='conditional-disengagement-release').length,12);
assert.equal(index.routes.get('sa288-reeds-disengagement').edges.filter(e=>e.startsWith('conditional-disengagement-')&&e!=='conditional-disengagement-release').length,10);
assert.match(index.sources.get('sf6-city-edition').note,/not an independent extra manuscript/);

  
// The Mahāvadānasūtra critical edition: distinguish prose, verse and lacuna.
assert.ok(index.routeEdges.get('mav2003-conditionality-prose-arising').has('vinnana-namarupa-reciprocal'));
assert.ok(!index.routes.get('mav2003-conditionality-prose-arising').nodes.includes('avijja'));
assert.ok(index.routes.get('mav2003-conditionality-prose-cessation').nodes.includes('avijja'));
assert.ok(index.routes.get('mav2003-conditionality-verse-upstream').nodes.includes('avijja'));
assert.ok(!index.routeEdges.get('mav2003-conditionality-verse-upstream').has('da-upadana-bhava'));
assert.ok(index.routes.get('mav2003-conditionality-verse-birth').nodes.includes('bhava'));
assert.equal(related(index,'fourfold-knowledge','mav2003-conditionality-fourfold').filter(e=>e.type==='object').length,11);
assert.ok(index.routes.get('mav2003-conditionality-aggregates').nodes.includes('khandha'));
assert.match(index.sources.get('mav2003-conditionality').note,/1982 SF 28 edition not individually collated/);

// Intention and renewal: textual variants, joint absence and different consequences.
assert.ok(index.routes.get('an377-renewal-established').nodes.includes('established-intention'));
assert.ok(index.routes.get('an377-renewal-established').nodes.includes('established-aspiration'));
assert.ok(!index.routes.get('an377-renewal-established').nodes.includes('established-consciousness'));
assert.ok(index.routes.get('sn1239-cetana-arising').nodes.includes('entry-namarupa'));
assert.ok(index.routes.get('sn1240-cetana-arising').nodes.includes('nati-inclination'));
assert.ok(index.routes.get('sa361-cetana-arising').nodes.includes('entry-namarupa'));
assert.ok(!index.routes.get('sa361-cetana-arising').nodes.includes('nati-inclination'));
for(const s of ['sa359','sa360','sa361']) assert.ok(!index.routeEdges.get(s+'-cetana-arising').has('latent-establish-consciousness'));
for(const s of ['sn1239','sn1240']) assert.ok(index.routeEdges.get(s+'-cetana-arising').has('latent-establish-consciousness'));
assert.ok(index.routes.get('sn1238-no-establishment').nodes.includes('no-intending-planning-tendency'));
assert.ok(index.routes.get('an3111-skillful').nodes.includes('pleasant-kamma-fruition'));
assert.ok(index.routes.get('an3111-skillful').nodes.includes('kamma-cessation'));
assert.ok(!index.routes.get('an3111-unskillful').nodes.includes('kamma-cessation'));
assert.ok(index.routes.get('sf159-formations-cessation').nodes.includes('productive-formations'));
assert.ok(!index.routes.has('sf159-formations-arising'));

// Identity and grasping: preserve witness-specific relations and the contrast with final release.
for(const id of ['sn2247-contact','sa45-identity','sa63-identity']) assert.ok(index.routeEdges.get(id+'-judgments').has('ignorance-contact-judgments'));
assert.ok(!index.routeEdges.get('sn228-agitation-arising').has('alteration-following'));
assert.ok(index.routeEdges.get('sn227-agitation-arising').has('alteration-following'));
assert.ok(index.routeEdges.get('sa43-agitation-arising').has('alteration-following'));
assert.ok(index.routes.get('sn227-agitation-absence').nodes.includes('aggregate-alteration'));
assert.ok(!index.routes.get('sa259-training-fruits').nodes.includes('sila'));
assert.ok(index.routes.get('ea341-training-fruits').nodes.includes('stream-entry'));
assert.ok(!index.routes.has('ea341-training-arahant'));
assert.ok(!index.routes.get('sa259-training-arahant').nodes.includes('satisampajanna'));
assert.ok(index.routes.get('sn22122-training-arahant').nodes.includes('satisampajanna'));
for(const id of ['an4159-motivation','sa564-motivation']) assert.ok(!index.routes.get(id+'-provisional').nodes.includes('sakkayaditthi'));

// Fetter groups are memberships, not sequential causal chains; variant editions are distinct.
assert.equal(index.routes.get('an1013-ten').nodes.length,13);
assert.equal(index.routeEdges.get('an1013-ten').size,12);
assert.ok(!index.routes.has('sf253-fetters-list'));
assert.ok(!index.routes.has('t12-fetters-higher-list'));
assert.ok(!index.routeEdges.get('ea406-fetters-seeing').has('three-fetters-truths'));
assert.ok(!index.routes.has('up-mn64-fetters-jhana'));
assert.ok(index.routeEdges.get('mn64-fetters-jhana').has('jh-aggregate-insight'));
assert.ok(!index.routeEdges.get('ma205-fetters-jhana').has('jh-aggregate-insight'));
assert.ok(index.routeEdges.get('ma205-fetters-jhana').has('jhana-arising-insight'));
assert.ok(!index.routeEdges.get('ma205-fetters-latency').has('escape-latent'));
assert.ok(!index.routes.has('sa820-fetters-first-two'));
assert.ok(!index.routes.has('an388-fetters-profile-early'));
assert.ok(index.routeEdges.get('an388-fetters-profile-full').has('profile-three-final'));
assert.ok(index.routeEdges.get('sn2289-five-lower-residue').has('lower-eradicated-residue'));
assert.ok(!index.routes.has('sa103-five-lower-residue'));

// Underlying tendencies: membership, witness limits and distinct practice criteria.
assert.equal(index.routeEdges.get('an711-anusaya-seven').size,7);
assert.equal(index.routeEdges.get('sf253-anusaya-preserved').size,1);
assert.ok(!index.routes.get('mn44-anusaya-pleasure').nodes.includes('second-jhana'));
assert.ok(!index.routes.get('ma210-anusaya-pleasure').nodes.includes('third-jhana'));
assert.ok(index.routes.get('up-mn44-anusaya-pleasure').nodes.includes('third-jhana'));
assert.ok(!index.routes.get('sa1029-anusaya-practice').nodes.includes('contact-feeling-contemplation'));
assert.ok(index.routes.get('sn368-anusaya-practice').nodes.includes('contact-feeling-contemplation'));
assert.ok(!index.routes.get('sa470-anusaya-darts').nodes.includes('compensatory-sensual-delight'));
assert.ok(index.routes.get('sn366-anusaya-darts').nodes.includes('compensatory-sensual-delight'));
assert.ok(index.routes.get('an4170-anusaya-cultivation').nodes.includes('path-repeated-cultivation'));
assert.equal(index.edges.get('hindrances-absence-vs-uprooted').type,'distinction');

// Influxes: exact list variants, conditional direction, practical categories and repeated cultivation.
assert.equal(index.routeEdges.get('mn9-asava-list').size,3);
assert.equal(index.routeEdges.get('sf253-asava-preserved').size,1);
assert.ok(!index.routes.has('sa344-asava-list'));
assert.ok(!index.routes.has('t31-asava-list'));
assert.ok(index.routeEdges.get('mn9-asava-diagnosis').has('influxes-origin-ignorance'));
for(const s of ['ma29-asava','sf172-asava','an663-asava','ma111-asava']) assert.ok(!index.routeEdges.get(s+'-diagnosis').has('influxes-origin-ignorance'));
assert.equal(index.routeEdges.get('mn2-asava-methods').size,7);
assert.equal(index.routeEdges.get('an658-asava-methods').size,6);
assert.ok(!index.routes.get('an658-asava-methods').nodes.includes('asava-seeing'));
assert.ok(index.routeEdges.get('up2069-asava-aggregate-awakening').has('up-aggregate-awakening'));
assert.ok(!index.routes.get('t12-samadhi-asava-ending').nodes.includes('aggregate-rise-fall-knowledge'));
assert.ok(index.routes.get('an441-asava-ending').nodes.includes('aggregate-rise-fall-knowledge'));
assert.ok(index.routes.get('senior5-asava-cultivation').nodes.includes('jhana'));
for(const s of ['sn22101-asava','sa263-asava','t1448-asava']) assert.ok(!index.routes.get(s+'-cultivation').nodes.includes('jhana'));
assert.ok(index.routeEdges.get('sa263-asava-erosion').has('cultivation-groups-tendencies'));
assert.ok(!index.routeEdges.get('sn22101-asava-erosion').has('cultivation-groups-tendencies'));
assert.equal(index.edges.get('influx-prevention-not-final-ending').type,'distinction');

// Path groups: common practices, variant labels, explicit equivalence only in context.
assert.equal(index.routeEdges.get('an413-four-effort-tasks').size,4);
assert.ok(index.routeEdges.get('sa879-labelled-efforts').has('sa879-abandonment-all-tasks'));
assert.ok(!index.routeEdges.get('sa879-labelled-efforts').has('striving-correspond-abandonment-striving'));
assert.ok(index.routeEdges.get('sn5113-bases-striving').has('striving-four-tasks'));
assert.ok(index.routeEdges.get('sa561-goal-striving').has('iddhipada-aspiration-craving'));
assert.ok(!index.routeEdges.get('sn5115-goal-striving').has('iddhipada-aspiration-craving'));
assert.ok(index.routeEdges.get('sn5120-outcomes').has('bases-influx-ending'));
assert.ok(index.routeEdges.get('sn5120-outcomes').has('bases-supernormal-iddhi'));
assert.ok(index.routeEdges.get('sn4843-faculties-powers').has('faculty-power-same-five'));
assert.equal(index.routeEdges.get('sn4843-faculties-powers').size,17);
assert.ok(index.routes.get('sa646-faculties-fields').nodes.includes('unshakable-confidence-four'));
assert.ok(!index.routes.get('sn488-faculties-fields').nodes.includes('unshakable-confidence-four'));
assert.ok(!index.routes.get('sa675-powers-fields').nodes.includes('entry-factors-four'));
assert.ok(!index.routes.has('sf253-path-groups-full'));
