"use client";

import Link from "next/link";
import { useActionState } from "react";
import { criarContaProfissional, type Estado } from "@/lib/auth/acoes";
import { CampoSenha } from "@/components/campo-senha";
import { EtapaDoCodigo } from "@/components/codigo";
import { Botao, Campo, Mensagens } from "@/components/form";

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

export function FormularioProfissional() {
  const [estado, acao, carregando] = useActionState(criarContaProfissional, {} as Estado);

  return (
    <>
      {estado.etapa === "codigo" ? (
        <EtapaDoCodigo pedido={estado} cadastro dica="Não chegou? Veja também o spam. Se você já tinha conta com este e-mail, use Entrar." />
      ) : (
        <form action={acao}>
          <Campo rotulo="Nome" name="nome" autoComplete="name" maxLength={80} defaultValue={estado.nome} required />
          <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={estado.email} required />
          <CampoSenha name="senha" autoComplete="new-password" minLength={8} dica="Pelo menos 8 caracteres." required />
          <div className="sgrid" style={{ marginTop: 12 }}>
            <label className="campo" style={{ marginTop: 0 }}>
              <span>Conselho</span>
              <select name="conselho" defaultValue="CRP" required>
                <option value="CRP">CRP</option>
                <option value="CRM">CRM</option>
              </select>
            </label>
            <label className="campo" style={{ marginTop: 0 }}>
              <span>Número</span>
              <input name="numero" maxLength={20} required />
            </label>
            <label className="campo" style={{ marginTop: 0 }}>
              <span>Estado</span>
              <select name="uf" defaultValue="SP" required>
                {UFS.map((uf) => (
                  <option key={uf}>{uf}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="hint" style={{ marginTop: 10 }}>
            Informe o número do seu registro no conselho. Por enquanto, ele não é verificado pelo app.
          </p>
          <Mensagens erro={estado.erro} />
          <Botao carregando={carregando}>{carregando ? "Criando…" : "Criar conta de profissional"}</Botao>
        </form>
      )}
      <p className="sub" style={{ marginTop: 16 }}>
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
    </>
  );
}
