import { ServicoMatricula } from '../servicos/ServicoMatricula.js';
import { ServicoAutenticacao } from '../servicos/ServicoAutenticacao.js';
const servico = new ServicoMatricula(), auth = new ServicoAutenticacao();
const lista = document.querySelector('#disciplinas-lista'), status = document.querySelector('#status-aluno');
let perfil, periodo;
function aviso(msg, tipo='info') { status.className = `alert alert-${tipo}`; status.textContent = msg; }
async function carregar() {
  try {
    perfil = await auth.exigirPerfil(['aluno']); periodo = await servico.periodoAtual();
    if (!periodo) { aviso('A secretaria ainda não abriu um período de matrícula.', 'warning'); return; }
    document.querySelector('#semestre').textContent = periodo.semestre;
    const aberto = new Date() >= new Date(periodo.inicio) && new Date() <= new Date(periodo.fim);
    document.querySelector('#prazo').textContent = aberto ? `Período aberto até ${new Date(periodo.fim).toLocaleString('pt-BR')}.` : 'Período de matrícula fechado.';
    const [disciplinas, matriculas] = await Promise.all([servico.listarDisciplinasDisponiveis(perfil.id, periodo.semestre), servico.listarMinhasMatriculas(periodo.semestre)]);
    lista.replaceChildren();
    if (!disciplinas.length) lista.innerHTML = '<div class="list-group-item">Nenhuma disciplina disponível.</div>';
    for (const d of disciplinas) {
      const mat = matriculas.find(m => m.disciplinas.id === d.id), row = document.createElement('div'); row.className='list-group-item d-flex flex-wrap align-items-center justify-content-between gap-3';
      const info=document.createElement('div'), name=document.createElement('strong'), detail=document.createElement('div'); name.textContent=`${d.codigo} · ${d.nome}`; detail.className='small text-secondary'; detail.textContent=`${d.creditos} créditos · ${d.inscritos}/60 vagas · ${d.professor_nome ?? 'Professor a definir'}`; info.append(name,detail); row.append(info);
      if (mat) { const badge=document.createElement('span'); badge.className='badge text-bg-success'; badge.textContent=mat.tipo_opcao==='obrigatoria'?'Obrigatória':'Alternativa'; row.append(badge);
        const cancel=document.createElement('button'); cancel.className='btn btn-outline-danger btn-sm'; cancel.textContent='Cancelar'; cancel.disabled=!aberto; cancel.onclick=async()=>{try{await servico.cancelarMatricula(mat.id); await carregar(); aviso('Matrícula cancelada.','success')}catch(e){aviso(e.message,'danger')}}; row.append(cancel);
      } else {
        const actions=document.createElement('div'); actions.className='d-flex gap-2';
        for(const [value,label] of [['obrigatoria','Adicionar obrigatória'],['alternativa','Adicionar alternativa']]) { const b=document.createElement('button'); b.className='btn btn-primary btn-sm'; b.textContent=label; b.disabled=!aberto || d.inscritos>=60; b.onclick=async()=>{try{await servico.solicitarMatricula(d.id,value,periodo.semestre); aviso('Matrícula confirmada e evento enviado à fila de cobranças.','success'); await carregar()}catch(e){aviso(e.message,'danger')}}; actions.append(b); }
        row.append(actions);
      }
      lista.append(row);
    }
  } catch(e) { aviso(e.message,'danger'); }
}
document.querySelector('#sair').onclick=async()=>{await auth.sair(); location.href='entrar.html'};
carregar();
