import { ServicoDisciplina } from '../servicos/ServicoDisciplina.js';
import { ServicoAutenticacao } from '../servicos/ServicoAutenticacao.js';
const servico=new ServicoDisciplina(), auth=new ServicoAutenticacao(), lista=document.querySelector('#turmas-lista'), status=document.querySelector('#status-professor');
function aviso(m,t='info'){status.className=`alert alert-${t}`;status.textContent=m}
async function carregar(){try{
 const professor=await auth.exigirPerfil(['professor']);
 const {data: disciplinas,error}=await (await import('../configuracao/cliente-supabase.js')).exigirSupabase().from('disciplinas').select('id,codigo,nome,creditos,semestre').eq('professor_id',professor.id).order('semestre',{ascending:false});
 if(error)throw error; lista.replaceChildren();
 for(const d of disciplinas){const alunos=await servico.listarAlunos(d.id), card=document.createElement('section');card.className='list-group-item';const title=document.createElement('h2');title.className='h6';title.textContent=`${d.codigo} · ${d.nome} (${d.semestre}) — ${alunos.length} aluno(s)`;card.append(title);const ul=document.createElement('ul');ul.className='mb-0';for(const a of alunos){const li=document.createElement('li');li.textContent=`${a.nome} · ${a.email}`;ul.append(li)}if(!alunos.length){const p=document.createElement('p');p.className='text-secondary mb-0';p.textContent='Ainda não há alunos inscritos.';card.append(p)}else card.append(ul);lista.append(card)}
 if(!disciplinas.length)lista.innerHTML='<div class="list-group-item">Você não possui disciplinas neste período.</div>';
}catch(e){aviso(e.message,'danger')}}
document.querySelector('#sair').onclick=async()=>{await auth.sair();location.href='entrar.html'};carregar();
