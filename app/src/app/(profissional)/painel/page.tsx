import Link from "next/link";
import { Suspense } from "react";
import { AtualizarAoVoltar } from "@/components/atualizar";
import { EsqueletoBloco } from "@/components/esqueleto";
import { NaoCarregou } from "@/components/tentar";
import { carregarCompromissos, carregarDiaDoTopo, carregarPedidos } from "@/lib/dados/agenda";
import { contarNaoLidas } from "@/lib/dados/mensagens";
import { opcional } from "@/lib/dados/opcional";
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
  // A lista de pacientes é o centro da tela; o resto pode falhar sem levar o painel junto.
  const lista = carregarLista();
  const [{ pacientes, hoje }, convites, encerrados, pedidos, agenda, naoLidas, compromissos] = await Promise.all([
    lista,
    opcional(carregarConvites()),
    opcional(carregarEncerrados()),
    opcional(carregarPedidos()),
    opcional(carregarDiaDoTopo().then((dia) => ({ dia }))),
    opcional(contarNaoLidas()),
    opcional(lista.then((l) => carregarCompromissos(l.hoje, l.hoje))),
  ]);
  const dia = agenda?.dia ?? null;
  const deHoje = dia?.data === hoje ? dia.itens : [];
  const mensagens = naoLidas && pacientes.reduce((t, p) => t + (naoLidas[p.id] ?? 0), 0);
  const faltou = [
    !pedidos && "os pedidos de alteração",
    !naoLidas && "as mensagens não lidas",
    !convites && "os convites",
    !encerrados && "os compartilhamentos encerrados",
  ].filter((f) => !!f);
  const semProxima = pacientes.filter((p) => semProximaSessao(p, hoje)).length;
  const comPedido = new Set((pedidos ?? []).filter((p) => p.de.data === hoje).map((p) => p.linkId));
  const meus = compromissos ?? [];
  // Sessões e compromissos numa lista só, por horário; o que não tem hora vai para o fim.
  const linhas = [...deHoje.map((s) => ({ hora: s.hora, s, c: null })), ...meus.map((c) => ({ hora: c.hora, s: null, c }))].sort((a, b) =>
    (a.hora ?? "99").localeCompare(b.hora ?? "99"),
  );

  const indicadores = [
    { nome: "Sessões hoje", n: agenda ? deHoje.length : null, legenda: meus.length ? `e ${plural(meus.length, "item seu", "itens seus")}` : "Na agenda", href: `/painel/agenda?ver=dia&de=${hoje}` },
    { nome: "Solicitações", n: pedidos?.length ?? null, legenda: "Aguardando resposta", href: "/painel/agenda" },
    { nome: "Mensagens", n: mensagens, legenda: "Não lidas", href: "/painel/pacientes?naoLidas=1" },
    { nome: "Sem próxima sessão", n: semProxima, legenda: "Revisar agenda", href: "/painel/pacientes?sessao=sem", atencao: semProxima > 0 },
  ];
  const pendencias = [
    !!pedidos?.length && { texto: plural(pedidos.length, "pedido de alteração", "pedidos de alteração"), area: "Agenda", href: "/painel/agenda" },
    !!mensagens && { texto: plural(mensagens, "mensagem não lida", "mensagens não lidas"), area: "Comunicação", href: "/painel/pacientes?naoLidas=1" },
    !!convites?.length && { texto: plural(convites.length, "convite aguardando aceite", "convites aguardando aceite"), area: "Vínculos", href: "/painel/convidar" },
    !!encerrados?.length && {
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
          <p className="hint">Três passos para começar:</p>
          <ol className="passos">
            <li>Convide o paciente. Você recebe um link para enviar a ele.</li>
            <li>Ele cria a conta, aceita o convite e escolhe o que compartilhar com você.</li>
            <li>Marque a próxima sessão. Antes dela, abra a ficha para ver o resumo do período.</li>
          </ol>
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
              <b>{i.n ?? "—"}</b>
              <small className={i.atencao ? "up" : undefined}>{i.n === null ? "Não carregou" : i.legenda}</small>
            </Link>
          </li>
        ))}
      </ul>

      <div className="painel-grade">
        <section className="blk" aria-labelledby="t-hoje">
          <div className="cabeca-bloco">
            <h3 id="t-hoje">Agenda de hoje</h3>
            <Link href={`/painel/agenda?ver=dia&de=${hoje}`} className="alink">
              Abrir o dia
            </Link>
          </div>
          {!agenda && <NaoCarregou oQue="as sessões de hoje" />}
          {!compromissos && <NaoCarregou oQue="os seus compromissos" />}
          {linhas.length > 0 && (
            <ul className="dia-lista">
              {linhas.map(({ s: i, c }) =>
                i ? (
                  <li key={`${i.linkId}-${i.tipo}`}>
                    <b className="hora">{i.hora ?? "—"}</b>
                    <div>
                      <b>{i.nome}</b>
                      <span>Consulta · {situacaoDaSessao(i.tipo, comPedido.has(i.linkId), i.confirmada)}</span>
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
                ) : (
                  <li key={c!.id} className="proprio">
                    <b className="hora">{c!.hora ?? "—"}</b>
                    <div>
                      <b>{c!.titulo}</b>
                      <span>{c!.hora ? "Compromisso" : "Nota do dia"}</span>
                      {c!.anotacao && <span className="anotacao">{c!.anotacao}</span>}
                    </div>
                    <Link href={`/painel/agenda?ver=dia&de=${hoje}`} className="alink" aria-label={`Abrir ${c!.titulo}`}>
                      Abrir
                    </Link>
                  </li>
                ),
              )}
            </ul>
          )}
          {agenda && !deHoje.length && (
            <p className="empty">
              Nenhuma sessão hoje.
              {dia && ` Próximo dia com sessão: ${fmt(dia.data)}, ${plural(dia.itens.length, "sessão", "sessões")}.`}
            </p>
          )}
        </section>

        <div>
          <section className="blk" aria-labelledby="t-pend">
            <h3 id="t-pend">Pendências operacionais</h3>
            {faltou.length > 0 && <NaoCarregou oQue={faltou.join(", ")} />}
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
              faltou.length === 0 && <p className="empty">Nada pendente.</p>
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
