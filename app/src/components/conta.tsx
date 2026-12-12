"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { avisar } from "@/components/avisos";
import { CampoSenha } from "@/components/campo-senha";
import { CampoCodigo } from "@/components/codigo";
import { Campo } from "@/components/form";
import { confirmarTrocaDeEmail, pedirTrocaDeEmail, trocarNome, trocarSenha } from "@/lib/auth/acoes-conta";
import { enviar } from "@/lib/envio";

type Aberto = "nome" | "email" | "senha" | null;

// Nome, e-mail e senha, cada um com o seu "Mudar". Um aberto por vez.
export function DadosDeAcesso(props: { nome: string | null; email: string | null }) {
  // Quem esqueceu a senha entra por código e chega aqui com o campo já aberto, mesmo se a tela já tinha sido visitada.
  const senha = useSearchParams().get("senha") === "1";
  return <Dados key={String(senha)} inicial={senha ? "senha" : null} {...props} />;
}

function Dados({ nome, email, inicial }: { nome: string | null; email: string | null; inicial: Aberto }) {
  const [aberto, setAberto] = useState<Aberto>(inicial);
  const fechar = () => setAberto(null);
  return (
    <div className="dados-acesso">
      <Linha rotulo="Nome" valor={nome ?? "Sem nome"} aberto={aberto === "nome"} abrir={() => setAberto("nome")}>
        <MudarNome nome={nome ?? ""} fechar={fechar} />
      </Linha>
      <Linha rotulo="E-mail" valor={email ?? "Sem e-mail"} aberto={aberto === "email"} abrir={() => setAberto("email")}>
        <MudarEmail atual={email ?? ""} fechar={fechar} />
      </Linha>
      <Linha rotulo="Senha" valor="Não mostrada" aberto={aberto === "senha"} abrir={() => setAberto("senha")}>
        <MudarSenha email={email ?? ""} fechar={fechar} />
      </Linha>
    </div>
  );
}

type PropsLinha = { rotulo: string; valor: string; aberto: boolean; abrir: () => void; children: ReactNode };

function Linha({ rotulo, valor, aberto, abrir, children }: PropsLinha) {
  return (
    <div className="linha-acesso">
      <div>
        <span className="hint">{rotulo}</span>
        <p>{valor}</p>
      </div>
      {aberto ? (
        children
      ) : (
        <button type="button" className="alink" onClick={abrir}>
          Mudar<span className="sr"> {rotulo.toLowerCase()}</span>
        </button>
      )}
    </div>
  );
}

type PropsFormulario = { aoEnviar: () => void; pendente: boolean; erro: string; botao: string; fechar: () => void; children: ReactNode };

function Formulario({ aoEnviar, pendente, erro, botao, fechar, children }: PropsFormulario) {
  return (
    <form
      className="confirma"
      onSubmit={(e) => {
        e.preventDefault();
        aoEnviar();
      }}
    >
      {children}
      <div className="acts">
        <button type="button" className="ghost" disabled={pendente} onClick={fechar}>
          Voltar
        </button>
        <button className="primary sm" disabled={pendente}>
          {pendente ? "Um instante…" : botao}
        </button>
      </div>
      <p role="status" className="err">{erro}</p>
    </form>
  );
}

function MudarNome({ nome, fechar }: { nome: string; fechar: () => void }) {
  const router = useRouter();
  const [valor, setValor] = useState(nome);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const salvar = () =>
    iniciar(async () => {
      const r = await enviar(() => trocarNome(valor));
      if (!r.ok) return setErro(r.erro);
      avisar("Nome trocado.");
      fechar();
      router.refresh();
    });
  return (
    <Formulario aoEnviar={salvar} pendente={pendente} erro={erro} botao="Salvar nome" fechar={fechar}>
      <Campo rotulo="Nome novo" name="nome-novo" autoComplete="name" maxLength={80} required autoFocus value={valor} onChange={(e) => setValor(e.target.value)} />
    </Formulario>
  );
}

function MudarEmail({ atual, fechar }: { atual: string; fechar: () => void }) {
  const router = useRouter();
  const [novo, setNovo] = useState("");
  // Depois do pedido, os códigos. O do endereço atual sai da tela quando já foi aceito.
  const [falta, setFalta] = useState<null | "atual" | "novo">(null);
  const [codigoAtual, setCodigoAtual] = useState("");
  const [codigoNovo, setCodigoNovo] = useState("");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  const pronto = () => {
    avisar("E-mail trocado. Use o novo para entrar.");
    fechar();
    router.refresh();
  };
  const pedir = () =>
    iniciar(async () => {
      const r = await enviar(() => pedirTrocaDeEmail(novo));
      setErro(r.ok ? "" : r.erro);
      if (!r.ok) return;
      if (r.trocado) return pronto();
      setNovo(r.novo);
      setFalta("atual");
    });
  const confirmar = () =>
    iniciar(async () => {
      const r = await enviar(() => confirmarTrocaDeEmail(novo, falta === "atual" ? codigoAtual : null, codigoNovo));
      if (r.ok) return pronto();
      setErro(r.erro);
      if ("falta" in r) setFalta(r.falta);
    });

  if (!falta) {
    return (
      <Formulario aoEnviar={pedir} pendente={pendente} erro={erro} botao="Enviar códigos" fechar={fechar}>
        <Campo
          rotulo="E-mail novo"
          name="email-novo"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          dica="Enviamos um código para o endereço atual e outro para o novo. O e-mail só muda com os dois."
        />
      </Formulario>
    );
  }
  return (
    <Formulario aoEnviar={confirmar} pendente={pendente} erro={erro} botao="Trocar e-mail" fechar={fechar}>
      {falta === "atual" ? (
        <CampoCodigo rotulo={`Código enviado para ${atual}`} name="codigo-atual" autoFocus value={codigoAtual} onChange={(e) => setCodigoAtual(e.target.value)} />
      ) : (
        <p className="ok-msg">Código de {atual} conferido.</p>
      )}
      <CampoCodigo rotulo={`Código enviado para ${novo}`} name="codigo-novo" value={codigoNovo} onChange={(e) => setCodigoNovo(e.target.value)} />
    </Formulario>
  );
}

function MudarSenha({ email, fechar }: { email: string; fechar: () => void }) {
  const [nova, setNova] = useState("");
  const [codigo, setCodigo] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const salvar = () =>
    iniciar(async () => {
      const r = await enviar(() => trocarSenha(nova, codigo ?? undefined));
      if (r.ok) {
        avisar("Senha trocada. Os outros aparelhos foram desconectados.");
        return fechar();
      }
      setErro(r.erro ?? "");
      if ("pedeCodigo" in r && r.pedeCodigo) setCodigo("");
    });
  return (
    <Formulario aoEnviar={salvar} pendente={pendente} erro={erro} botao="Trocar senha" fechar={fechar}>
      {/* Para o gerenciador de senhas saber de qual conta é. */}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <CampoSenha
        rotulo="Senha nova"
        name="senha-nova"
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
        required
        autoFocus
        value={nova}
        onChange={(e) => setNova(e.target.value)}
        dica="Pelo menos 8 caracteres. Trocar desconecta os outros aparelhos."
      />
      {codigo !== null && (
        <CampoCodigo
          rotulo={`Código enviado para ${email}`}
          name="codigo-senha"
          autoFocus
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          dica="Como faz tempo que você entrou, confirme que é você."
        />
      )}
    </Formulario>
  );
}
