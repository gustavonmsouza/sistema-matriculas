import { ServicoDisciplina } from '../servicos/ServicoDisciplina.js';
import { ServicoAutenticacao } from '../servicos/ServicoAutenticacao.js';

const service=new ServicoDisciplina(),auth=new ServicoAutenticacao(),msg=document.querySelector('#status-secretaria');
let state={cursos:[],disciplinas:[],professores:[],perfis:[],curriculos:[],eventos:[]};
const $=selector=>document.querySelector(selector);
function aviso(texto,tipo='info'){msg.className=`alert alert-${tipo}`;msg.textContent=texto}
function option(select,label,value){select.add(new Option(label,value))}
function selectIds(select){return [...select.selectedOptions].map(x=>x.value)}
function setMulti(select,values){for(const o of select.options)o.selected=values.includes(o.value)}
function montarDisciplinasCurriculo(){
 const obrig=$('#disciplinas-obrigatorias'),opt=$('#disciplinas-optativas'),selectedSemester=$('#semestre-curriculo')?.value;
 const requiredIds=selectIds(obrig),optionalIds=selectIds(opt);obrig.replaceChildren();opt.replaceChildren();
 for(const d of state.disciplinas){if(selectedSemester&&d.semestre!==selectedSemester)continue;const label=`${d.codigo} · ${d.nome} (${d.semestre})`;option(obrig,label,d.id);option(opt,label,d.id)}
 setMulti(obrig,requiredIds);setMulti(opt,optionalIds);
}

async function carregar(){
 try{
  await auth.exigirPerfil(['secretaria']);
  [state.cursos,state.disciplinas,state.professores,state.perfis,state.curriculos,state.eventos]=await Promise.all([
   service.listarCursos(),service.listarDisciplinas(),service.listarProfessores(),service.listarPerfis(),service.listarCurriculos(),service.listarEventosCobranca()
  ]);
  montarSelects();renderCursos();renderDisciplinas();renderPerfis();renderCurriculos();renderEventos();aviso('Dados carregados.');
 }catch(e){aviso(e.message,'danger')}
}
function montarSelects(){
 const curso=$('#curso-perfil'),cursoCurriculo=$('#curso-curriculo'),prof=$('#professor-disciplina'),obrig=$('#disciplinas-obrigatorias'),opt=$('#disciplinas-optativas');
 for(const s of [curso,cursoCurriculo,prof,obrig,opt])s.replaceChildren();
 option(curso,'Selecione o curso','');option(cursoCurriculo,'Selecione o curso','');option(prof,'Sem professor atribuído','');
 for(const c of state.cursos){option(curso,`${c.nome} · ${c.creditos} créditos`,c.id);option(cursoCurriculo,c.nome,c.id)}
 for(const p of state.professores)option(prof,p.nome,p.id);
 montarDisciplinasCurriculo();
}
function renderCursos(){
 const list=$('#cursos-lista');list.replaceChildren();
 for(const c of state.cursos){const row=document.createElement('div');row.className='list-group-item d-flex justify-content-between gap-2';const text=document.createElement('span');text.textContent=`${c.nome} · ${c.creditos} créditos`;const actions=document.createElement('div');actions.className='btn-group btn-group-sm';
  const edit=document.createElement('button');edit.className='btn btn-outline-primary';edit.textContent='Editar';edit.onclick=()=>{$('#curso-id').value=c.id;$('#curso-nome').value=c.nome;$('#curso-creditos').value=c.creditos;$('#curso-nome').focus()};
  const del=document.createElement('button');del.className='btn btn-outline-danger';del.textContent='Remover';del.onclick=async()=>{if(!confirm(`Remover o curso ${c.nome}?`))return;try{await service.removerCurso(c.id);aviso('Curso removido.','success');await carregar()}catch(e){aviso(e.message,'danger')}};
  actions.append(edit,del);row.append(text,actions);list.append(row);
 }
}
function renderDisciplinas(){
 const list=$('#disciplinas-lista');list.replaceChildren();
 for(const d of state.disciplinas){const row=document.createElement('div');row.className='list-group-item d-flex justify-content-between gap-2';const text=document.createElement('span');text.textContent=`${d.codigo} · ${d.nome} · ${d.semestre}`;const actions=document.createElement('div');actions.className='btn-group btn-group-sm';
  const edit=document.createElement('button');edit.className='btn btn-outline-primary';edit.textContent='Editar';edit.onclick=()=>{$('#disciplina-id').value=d.id;$('#disciplina-status').value=d.status;$('#codigo-disciplina').value=d.codigo;$('#nome-disciplina').value=d.nome;$('#creditos-disciplina').value=d.creditos;$('#semestre-disciplina').value=d.semestre;$('#professor-disciplina').value=d.professor_id??'';$('#codigo-disciplina').focus()};
  const del=document.createElement('button');del.className='btn btn-outline-danger';del.textContent='Remover';del.onclick=async()=>{if(!confirm(`Remover ${d.codigo} · ${d.nome}?`))return;try{await service.removerDisciplina(d.id);aviso('Disciplina removida.','success');await carregar()}catch(e){aviso(e.message,'danger')}};
  actions.append(edit,del);row.append(text,actions);list.append(row);
 }
}
function renderPerfis(){
 const list=$('#usuarios-lista');list.replaceChildren();
 for(const p of state.perfis.filter(x=>x.papel!=='secretaria')){const row=document.createElement('div');row.className='list-group-item d-flex justify-content-between gap-2';const text=document.createElement('span');text.textContent=`${p.nome} · ${p.email} · ${p.papel}${p.papel==='aluno'?` · ${p.cursos?.nome??'sem curso'}`:p.departamento?` · ${p.departamento}`:''}`;const actions=document.createElement('div');actions.className='btn-group btn-group-sm';
  const edit=document.createElement('button');edit.className='btn btn-outline-primary';edit.textContent='Editar';edit.onclick=()=>{$('#perfil-id').value=p.id;$('#perfil-nome').value=p.nome;$('#perfil-email').value=p.email;$('#perfil-email').readOnly=true;$('#perfil-papel').value=p.papel;$('#curso-perfil').disabled=p.papel!=='aluno';$('#curso-perfil').value=p.curso_id??'';$('#perfil-departamento').value=p.departamento??'';$('#perfil-departamento').disabled=p.papel!=='professor';$('#senha-inicial').required=false;$('#senha-inicial').value='';$('#senha-inicial').placeholder='Deixe vazio para manter';$('#perfil-nome').focus()};
  const del=document.createElement('button');del.className='btn btn-outline-danger';del.textContent='Remover';del.onclick=async()=>{if(!confirm(`Remover a conta de ${p.nome}?`))return;try{await service.removerPerfil(p.id);aviso('Conta removida.','success');await carregar()}catch(e){aviso(e.message,'danger')}};
  actions.append(edit,del);row.append(text,actions);list.append(row);
 }
}
function renderCurriculos(){
 const list=$('#curriculos-lista');list.replaceChildren();
 for(const c of state.curriculos){const row=document.createElement('section');row.className='list-group-item';const heading=document.createElement('div');heading.className='d-flex justify-content-between gap-2';const title=document.createElement('strong');title.textContent=`${c.cursos.nome} · ${c.semestre}`;const actions=document.createElement('div');actions.className='btn-group btn-group-sm';
  const edit=document.createElement('button');edit.className='btn btn-outline-primary';edit.textContent='Editar';edit.onclick=()=>{const obrig=[],opt=[];for(const i of c.itens_curriculo)(i.obrigatoria?obrig:opt).push(i.disciplina_id);$('#curriculo-id').value=c.id;$('#curso-curriculo').value=c.curso_id;$('#semestre-curriculo').value=c.semestre;montarDisciplinasCurriculo();setMulti($('#disciplinas-obrigatorias'),obrig);setMulti($('#disciplinas-optativas'),opt);$('#curso-curriculo').focus()};
  const del=document.createElement('button');del.className='btn btn-outline-danger';del.textContent='Remover';del.onclick=async()=>{if(!confirm(`Remover o currículo ${c.cursos.nome} · ${c.semestre}?`))return;try{await service.removerCurriculo(c.id);aviso('Currículo removido.','success');await carregar()}catch(e){aviso(e.message,'danger')}};actions.append(edit,del);heading.append(title,actions);row.append(heading);
  const ul=document.createElement('ul');ul.className='mb-0 mt-2';for(const i of c.itens_curriculo){const li=document.createElement('li');li.textContent=`${i.disciplinas.codigo} · ${i.disciplinas.nome} — ${i.obrigatoria?'Obrigatória':'Optativa'}`;ul.append(li)}row.append(ul);list.append(row);
 }
}
function renderEventos(){
 const list=$('#eventos-cobranca');list.replaceChildren();
 for(const event of state.eventos){const row=document.createElement('div');row.className='list-group-item d-flex justify-content-between gap-2';const text=document.createElement('span');text.textContent=`#${event.id} · ${event.tipo_evento} · ${event.status} · tentativa ${event.tentativas}${event.erro?` · ${event.erro}`:''}`;row.append(text);
  if(event.status==='erro'){const retry=document.createElement('button');retry.className='btn btn-outline-primary btn-sm';retry.textContent='Tentar novamente';retry.onclick=async()=>{try{await service.reenviarEventoCobranca(event.id);aviso('Evento voltou para a fila.','success');await carregar()}catch(e){aviso(e.message,'danger')}};row.append(retry)}list.append(row);
 }
 if(!state.eventos.length){const empty=document.createElement('div');empty.className='list-group-item';empty.textContent='Nenhum evento de cobrança ainda.';list.append(empty)}
}

$('#form-curso').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;try{await service.salvarCurso({id:$('#curso-id').value||undefined,nome:$('#curso-nome').value.trim(),creditos:Number($('#curso-creditos').value)});form.reset();$('#curso-id').value='';aviso('Curso salvo.','success');await carregar()}catch(x){aviso(x.message,'danger')}});
$('#form-disciplina').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;try{await service.salvarDisciplina({id:$('#disciplina-id').value||undefined,status:$('#disciplina-status').value||undefined,codigo:$('#codigo-disciplina').value.trim(),nome:$('#nome-disciplina').value.trim(),creditos:Number($('#creditos-disciplina').value),semestre:$('#semestre-disciplina').value.trim(),professor_id:$('#professor-disciplina').value||null});form.reset();$('#disciplina-id').value='';$('#disciplina-status').value='';aviso('Disciplina salva.','success');await carregar()}catch(x){aviso(x.message,'danger')}});
$('#form-perfil').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;try{const id=$('#perfil-id').value||null,papel=$('#perfil-papel').value,cursoId=$('#curso-perfil').value||null;if(papel==='aluno'&&!cursoId)throw new Error('Selecione o curso do aluno.');await service.salvarPerfil({id,nome:$('#perfil-nome').value.trim(),email:$('#perfil-email').value.trim(),papel,curso_id:cursoId,departamento:$('#perfil-departamento').value.trim(),senha:$('#senha-inicial').value||undefined});form.reset();$('#perfil-id').value='';$('#perfil-email').readOnly=false;$('#curso-perfil').disabled=true;$('#perfil-departamento').disabled=true;$('#senha-inicial').required=true;$('#senha-inicial').placeholder='Senha inicial (mínimo 8 caracteres)';aviso('Conta salva.','success');await carregar()}catch(x){aviso(x.message,'danger')}});
$('#perfil-papel').addEventListener('change',e=>{$('#curso-perfil').disabled=e.target.value!=='aluno';if(e.target.value!=='aluno')$('#curso-perfil').value='';$('#perfil-departamento').disabled=e.target.value!=='professor';if(e.target.value!=='professor')$('#perfil-departamento').value=''});
$('#semestre-curriculo').addEventListener('input',montarDisciplinasCurriculo);
$('#form-periodo').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;try{const f=new FormData(form);await service.criarPeriodo({semestre:f.get('semestre'),inicio:new Date(f.get('inicio')).toISOString(),fim:new Date(f.get('fim')).toISOString()});aviso('Período de matrícula aberto.','success');form.reset()}catch(x){aviso(x.message,'danger')}});
$('#form-curriculo').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;try{const ids=[...selectIds($('#disciplinas-obrigatorias')).map(id=>({id,obrigatoria:true})),...selectIds($('#disciplinas-optativas')).map(id=>({id,obrigatoria:false}))];if(!ids.length)throw new Error('Selecione as disciplinas do currículo.');if(new Set(ids.map(x=>x.id)).size!==ids.length)throw new Error('Uma disciplina não pode estar nos dois grupos.');await service.salvarCurriculo({id:$('#curriculo-id').value||null,cursoId:$('#curso-curriculo').value,semestre:$('#semestre-curriculo').value.trim(),disciplinas:ids});form.reset();$('#curriculo-id').value='';aviso('Currículo salvo.','success');await carregar()}catch(x){aviso(x.message,'danger')}});
$('#form-encerramento').addEventListener('submit',async e=>{e.preventDefault();try{const f=new FormData(e.currentTarget);await service.encerrarSemestre(f.get('semestre'));aviso('Semestre encerrado: disciplinas com menos de três inscritos foram canceladas.','success')}catch(x){aviso(x.message,'danger')}});
$('#sair').onclick=async()=>{await auth.sair();location.href='entrar.html'};
carregar();
