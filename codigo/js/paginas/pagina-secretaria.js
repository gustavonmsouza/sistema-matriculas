import { ServicoDisciplina } from '../servicos/ServicoDisciplina.js';
import { ServicoAutenticacao } from '../servicos/ServicoAutenticacao.js';
const service=new ServicoDisciplina(), auth=new ServicoAutenticacao(), msg=document.querySelector('#status-secretaria');
function aviso(m,t='info'){msg.className=`alert alert-${t}`;msg.textContent=m}
async function preparar(){try{
 await auth.exigirPerfil(['secretaria']);
 const [cursos,disciplinas,professores,curriculos]=await Promise.all([service.listarCursos(),service.listarDisciplinas(),service.listarProfessores(),service.listarCurriculos()]);
 const course=document.querySelector('#curso'), ds=document.querySelector('#disciplinas-curriculo'), professor=document.querySelector('#professor-disciplina');
 for(const x of cursos){const o=new Option(`${x.nome} (${x.creditos} créditos)`,x.id);course.add(o)}
 for(const x of disciplinas){const o=new Option(`${x.codigo} · ${x.nome} (${x.semestre})`,x.id);ds.add(o)}
 for(const x of professores)professor.add(new Option(x.nome,x.id));
 const lista=document.querySelector('#curriculos-lista');lista.replaceChildren();
 for(const c of curriculos){const row=document.createElement('div');row.className='list-group-item';const strong=document.createElement('strong');strong.textContent=`${c.cursos.nome} · ${c.semestre}`;row.append(strong);const ul=document.createElement('ul');for(const i of c.itens_curriculo){const li=document.createElement('li');li.textContent=`${i.disciplinas.codigo} · ${i.disciplinas.nome} (${i.disciplinas.creditos} créditos)`;ul.append(li)}row.append(ul);lista.append(row)}
 }catch(e){aviso(e.message,'danger')}}
document.querySelector('#form-disciplina').addEventListener('submit',async e=>{e.preventDefault();try{const f=new FormData(e.currentTarget);await service.criarDisciplina({codigo:f.get('codigo'),nome:f.get('nome'),creditos:Number(f.get('creditos')),professorId:f.get('professor_id')||null,semestre:f.get('semestre')});aviso('Disciplina cadastrada.','success');location.reload()}catch(x){aviso(x.message,'danger')}});
document.querySelector('#form-periodo').addEventListener('submit',async e=>{e.preventDefault();try{const f=new FormData(e.currentTarget);await service.criarPeriodo({semestre:f.get('semestre'),inicio:f.get('inicio'),fim:f.get('fim')});aviso('Período de matrícula aberto.','success');e.currentTarget.reset()}catch(x){aviso(x.message,'danger')}});
document.querySelector('#form-curriculo').addEventListener('submit',async e=>{e.preventDefault();try{const f=new FormData(e.currentTarget), ids=f.getAll('disciplina_ids');if(!ids.length)throw new Error('Selecione ao menos uma disciplina.');await service.salvarCurriculo({cursoId:f.get('curso_id'),semestre:f.get('semestre'),disciplinas:ids.map(id=>({id,obrigatoria:true}))});aviso('Currículo salvo.','success');location.reload()}catch(x){aviso(x.message,'danger')}});
document.querySelector('#form-encerramento').addEventListener('submit',async e=>{e.preventDefault();try{const f=new FormData(e.currentTarget);await service.encerrarSemestre(f.get('semestre'));aviso('Semestre encerrado: disciplinas com menos de três inscritos foram canceladas.','success')}catch(x){aviso(x.message,'danger')}});
document.querySelector('#sair').onclick=async()=>{await auth.sair();location.href='entrar.html'};preparar();
