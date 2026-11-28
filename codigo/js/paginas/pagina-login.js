import { ServicoAutenticacao } from '../servicos/ServicoAutenticacao.js';
const formulario = document.querySelector('#formulario-login');
const mensagem = document.querySelector('#mensagem-login');
const autenticacao = new ServicoAutenticacao();
formulario?.addEventListener('submit', async (evento) => {
  evento.preventDefault(); const botao = formulario.querySelector('button'); botao.disabled = true;
  try {
    const dados = new FormData(formulario);
    const sessao = await autenticacao.entrar(dados.get('email'), dados.get('senha'));
    mensagem.textContent = `Bem-vindo, ${sessao.perfil.nome}.`;
    const destino = { aluno: 'aluno.html', professor: 'professor.html', secretaria: 'secretaria.html' }[sessao.perfil.papel];
    if (!destino) throw new Error('Perfil sem área correspondente.');
    location.href = destino;
  } catch (erro) { mensagem.textContent = erro.message; botao.disabled = false; }
});
