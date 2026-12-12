import Link from "next/link";
import { Suspense } from "react";
import { AtualizarAoVoltar } from "@/components/atualizar";
import { EsqueletoBloco } from "@/components/esqueleto";
import { carregarDiaDoTopo, carregarPedidos } from "@/lib/dados/agenda";
import { contarNaoLidas } from "@/lib/dados/mensagens";
import { carregarConvites, carregarEncerrados, carregarLista } from "@/lib/dados/profissional";
import { fmt, parse } from "@/lib/datas";
import { semProximaSessao, situacaoDaSessao } from "@/lib/pacientes";

const assuntos = (n: number) => (n === 0 ? "nenhum assunto anotado" : n === 1 ? "1 assunto anotado" : `${n} assuntos anotados`);
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// Painel: o que acontece hoje, o que está pendente e quem pede uma ação administrativa. Nada de leitura clínica.
export default function PainelPage() {
  return (
    <>
      <AtualizarAoVoltar />
      <Suspense fallback={<EsqueletoBloco altura={360} />}>
        <Inicio />
      </Suspense>
    </>
  );
}

async function Inicio() {
  const [{ pacientes, hoje }, convites, encerrados, pedidos, dia, naoLidas] = await Promise.all([
    carregarLista(),
    carregarConvites(),
    carregarEncerrados(),
    carregarPedidos(),
    carregarDiaDoTopo(),
    contarNaoLidas(),
  ]);
  const deHoje = dia?.data === hoje ? dia.itens : [];
  const mensagens = pacientes.reduce((t, p) => t + (naoLidas[p.id] ?? 0), 0);
  const semProxima = pacientes.filter((p) => semProximaSessao(p, hoje)).length;
  const comPedido = new Set(pedidos.filter((p) => p.de.data === hoje).map((p) => p.linkId));

  const indicadores = [
    { nome: "Sessões hoje", n: deHoje.length, legenda: "Na agenda", href: "/painel/agenda" },
    { nome: "Solicitações", n: pedidos.length, legenda: "Aguardando resposta", href: "/painel/agenda" },
    { nome: "Mensagens", n: mensagens, legenda: "Não lidas", href: "/painel/pacientes?naoLidas=1" },
    { nome: "Sem próxima sessão", n: semProxima, legenda: "Revisar agenda", href: "/painel/pacientes?sessao=sem", atencao: semProxima > 0 },
  ];
  const pendencias = [
    pedidos.length > 0 && { texto: plural(pedidos.length, "pedido de alteração", "pedidos de alteração"), area: "Agenda", href: "/painel/agenda" },
    mensagens > 0 && { texto: plural(mensagens, "mensagem não lida", "mensagens não lidas"), area: "Comunicação", href: "/painel/pacientes?naoLidas=1" },
    convites.length > 0 && { texto: plural(convites.length, "convite aguardando aceite", "convites aguardando aceite"), area: "Vínculos", href: "/painel/convidar" },
    encerrados.length > 0 && {
      texto: plural(encerrados.length, "compartilhamento encerrado pelo paciente", "compartilhamentos encerrados pelo paciente"),
      area: "Vínculos, nos últimos 30 dias",
      href: "/painel/pacientes?vinculo=encerrados",
    },
  ].filter((p) => !!p);

  return (
    <>
      <header className="topo">
        <div>
          <h2 className="ptitle">Painel</h2>
          <p className="hint">Visão operacional dos seus atendimentos</p>
        </div>
        <p className="data">{parse(hoje).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" }).replace(".", "")}</p>
      </header>

      {pacientes.length === 0 && (
        <div className="blk">
          <h3>Nenhum paciente ainda</h3>
          <p className="hint" style={{ marginBottom: 12 }}>
            Convide um paciente. Ele recebe um link, cria a conta e aceita o compartilhamento. Depois disso, o que ele
            compartilhar aparece aqui.
          </p>
          <Link href="/painel/convidar" className="primary sm">
            Convidar paciente
          </Link>
        </div>
      )}

      <ul className="indicadores">
        {indicadores.map((i) => (
          <li key={i.nome}>
            <Link href={i.href}>
              <span>{i.nome}</span>
              <b>{i.n}</b>
              <small className={i.atencao ? "up" : undefined}>{i.legenda}</small>
            </Link>
          </li>
        ))}
      </ul>

      <div className="painel-grade">
        <section className="blk" aria-labelledby="t-hoje">
          <div className="cabeca-bloco">
            <h3 id="t-hoje">Agenda de hoje</h3>
            <Link href="/painel/agenda" className="alink">
              Ver agenda
            </Link>
          </div>
          {deHoje.length ? (
            <ul className="dia-lista">
              {deHoje.map((i) => (
                <li key={`${i.linkId}-${i.tipo}`}>
                  <b className="hora">{i.hora ?? "—"}</b>
                  <div>
                    <b>{i.nome}</b>
                    <span>{situacaoDaSessao(i.tipo, comPedido.has(i.linkId))}</span>
                    {i.tipo !== "feita" && (
                      <span>
                        {[
                          i.ve.registros ? `Registrou ${i.registros} de ${plural(i.dias, "dia", "dias")}` : "Registros não compartilhados",
                          i.ve.assuntos ? assuntos(i.assuntos) : "assuntos não compartilhados",
                        ].join(" · ")}
                      </span>
                    )}
                  </div>
                  <Link href={`/painel/pacientes/${i.linkId}`} className="alink" aria-label={`Abrir ficha de ${i.nome}`}>
                    Abrir ficha
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">
              Nenhuma sessão hoje.
              {dia && ` Próximo dia com sessão: ${fmt(dia.data)}, ${plural(dia.itens.length, "sessão", "sessões")}.`}
            </p>
          )}
        </section>

        <div>
          <section className="blk" aria-labelledby="t-pend">
            <h3 id="t-pend">Pendências operacionais</h3>
            {pendencias.length ? (
              <ul className="pendencias">
                {pendencias.map((p) => (
                  <li key={p.area + p.href}>
                    <Link href={p.href}>
                      <b>{p.texto}</b>
                      <small>{p.area}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">Nada pendente.</p>
            )}
          </section>
          <section className="blk" aria-labelledby="t-acomp">
            <h3 id="t-acomp">Acompanhamentos</h3>
            <p className="soma">
              <b>Pacientes sem próxima sessão</b>
              <span>{semProxima}</span>
            </p>
            <p>
              <b>Registros recentes</b>
            </p>
            <p className="hint" style={{ marginBottom: 12 }}>
              Consulte a atividade, sem inferir estado clínico ou risco.
            </p>
            <Link href="/painel/pacientes" className="ghost link-botao">
              Abrir lista
            </Link>
          </section>
        </div>
      </div>
      <p className="note">Indicadores administrativos. Não são alertas clínicos nem monitoramento em tempo real.</p>
    </>
  );
}
