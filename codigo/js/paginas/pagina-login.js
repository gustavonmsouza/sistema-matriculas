import { ServicoAutenticacao } from '../servicos/ServicoAutenticacao.js';
const formulario = document.querySelector('#formulario-login');
const mensagem = document.querySelector('#mensagem-login');
const autenticacao = new ServicoAutenticacao();
formulario?.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const dados = new FormData(formulario);
  try { await autenticacao.entrar(dados.get('email'), dados.get('senha')); }
  catch (erro) { mensagem.textContent = erro.message; }
});
