import { ServicoMatricula } from '../servicos/ServicoMatricula.js';
import { ServicoAutenticacao } from '../servicos/ServicoAutenticacao.js';
import { exigirSupabase } from '../configuracao/cliente-supabase.js';
import { ConfirmacaoMatricula } from '../modelos/confirmacao-matricula.js';

const servico=new ServicoMatricula(), auth=new ServicoAutenticacao();
const lista=document.querySelector('#disciplinas-lista'), status=document.querySelector('#status-aluno'), confirmar=document.querySelector('#confirmar-matricula');
let perfil,periodo;
function aviso(m,t='info'){status.className=`alert alert-${t}`;status.textContent=m}
async function carregar(){
 try{
  perfil=await auth.exigirPerfil(['aluno']); periodo=await servico.periodoAtual();
  if(!periodo){aviso('A secretaria ainda não abriu um período de matrícula.','warning');lista.replaceChildren();return}
  document.querySelector('#semestre').textContent=periodo.semestre;
  const aberto=new Date()>=new Date(periodo.inicio)&&new Date()<=new Date(periodo.fim);
  document.querySelector('#prazo').textContent=aberto?`Período aberto até ${new Date(periodo.fim).toLocaleString('pt-BR')}.`:'Período de matrícula fechado.';
  const db=exigirSupabase();
  const [disciplinas,matriculas,confirmacao]=await Promise.all([
   servico.listarDisciplinasDisponiveis(perfil.id,periodo.semestre),servico.listarMinhasMatriculas(periodo.semestre),
   db.from('confirmacoes_matricula').select('aluno_id,semestre,confirmada_em').eq('aluno_id',perfil.id).eq('semestre',periodo.semestre).maybeSingle()
  ]);
  if(confirmacao.error)throw confirmacao.error;
  const confirmacaoModelo=confirmacao.data?new ConfirmacaoMatricula({alunoId:confirmacao.data.aluno_id,semestre:confirmacao.data.semestre,confirmadaEm:confirmacao.data.confirmada_em}):null;
  const confirmada=Boolean(confirmacaoModelo), obrigatorias=matriculas.filter(m=>m.tipo_opcao==='obrigatoria').length, alternativas=matriculas.filter(m=>m.tipo_opcao==='alternativa').length;
  document.querySelector('#progresso-matricula').textContent=`Obrigatórias: ${obrigatorias}/4 · Alternativas: ${alternativas}/2${confirmada?' · confirmada':''}`;
  confirmar.disabled=!aberto||confirmada||obrigatorias!==4||alternativas!==2;
  confirmar.hidden=confirmada;
  lista.replaceChildren();
  if(!disciplinas.length)lista.innerHTML='<div class="list-group-item">Não há disciplinas disponíveis no seu currículo para este semestre.</div>';
  for(const d of disciplinas){
   const matricula=matriculas.find(m=>m.disciplinas.id===d.id), row=document.createElement('div');row.className='list-group-item d-flex flex-wrap align-items-center justify-content-between gap-3';
   const info=document.createElement('div'), title=document.createElement('strong'), detail=document.createElement('div');
   title.textContent=`${d.codigo} · ${d.nome}`;detail.className='small text-secondary';detail.textContent=`${d.creditos} créditos · ${d.inscritos}/60 vagas · ${d.professor_nome??'Professor a definir'} · ${d.obrigatoria?'Obrigatória':'Optativa'}`;info.append(title,detail);row.append(info);
   if(matricula){const label=document.createElement('span');label.className='badge text-bg-success';label.textContent=matricula.tipo_opcao==='obrigatoria'?'Selecionada como obrigatória':'Selecionada como alternativa';row.append(label);
    const cancel=document.createElement('button');cancel.className='btn btn-outline-danger btn-sm';cancel.textContent='Cancelar';cancel.disabled=!aberto;cancel.onclick=async()=>{try{await servico.cancelarMatricula(matricula.id);aviso('Matrícula cancelada. A confirmação foi reaberta.','success');await carregar()}catch(e){aviso(e.message,'danger')}};row.append(cancel);
   }else{
    const tipo=d.obrigatoria?'obrigatoria':'alternativa';const b=document.createElement('button');b.className='btn btn-primary btn-sm';b.textContent=d.obrigatoria?'Adicionar obrigatória':'Adicionar alternativa';
    b.disabled=!aberto||confirmada||d.inscritos>=60||(d.obrigatoria?obrigatorias>=4:alternativas>=2);
    b.onclick=async()=>{try{await servico.solicitarMatricula(d.id,tipo,periodo.semestre);aviso('Opção adicionada.','success');await carregar()}catch(e){aviso(e.message,'danger')}};row.append(b);
   }
   lista.append(row);
  }
 }catch(e){aviso(e.message,'danger')}
}
confirmar.addEventListener('click',async()=>{confirmar.disabled=true;try{await servico.confirmarMatricula(periodo.semestre);aviso('Matrícula confirmada: quatro obrigatórias e duas alternativas.','success');await carregar()}catch(e){aviso(e.message,'danger');confirmar.disabled=false}});
document.querySelector('#sair').onclick=async()=>{await auth.sair();location.href='entrar.html'};
carregar();
