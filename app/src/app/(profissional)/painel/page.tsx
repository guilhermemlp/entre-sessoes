import Link from "next/link";
import { Suspense } from "react";
import { AtualizarAoVoltar } from "@/components/atualizar";
import { EsqueletoBloco } from "@/components/esqueleto";
import { ListaCurta } from "@/components/lista-curta";
import { CartaoPedido } from "@/components/pedido";
import { FaixaSemana } from "@/components/semana";
import { carregarDiaDoTopo, carregarPedidos, carregarSemana } from "@/lib/dados/agenda";
import { contarNaoLidas } from "@/lib/dados/mensagens";
import { carregarConvites, carregarEncerrados, carregarLista } from "@/lib/dados/profissional";
import { cap, fmt, rel } from "@/lib/datas";

const assuntos = (n: number) => (n === 0 ? "nenhum assunto anotado" : n === 1 ? "1 assunto anotado" : `${n} assuntos anotados`);

// R2: o que o profissional precisa antes da próxima sessão. A lista de pacientes fica na lateral; no celular, embaixo.
export default function PainelPage() {
  return (
    <>
      <AtualizarAoVoltar />
      <Suspense fallback={<EsqueletoBloco />}>
        <Inicio />
      </Suspense>
    </>
  );
}

async function Inicio() {
  const [{ pacientes, nome, hoje }, convites, encerrados, pedidos, semana, dia, naoLidas] = await Promise.all([
    carregarLista(),
    carregarConvites(),
    carregarEncerrados(),
    carregarPedidos(),
    carregarSemana(undefined),
    carregarDiaDoTopo(),
    contarNaoLidas(),
  ]);
  const comMensagem = pacientes.filter((p) => naoLidas[p.id] > 0);
  const olhar = pacientes.filter((p) => p.olhar.length > 0);
  return (
    <div className="vazio-painel">
      <h3 style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{nome ? `Olá, ${nome}` : "Painel"}</h3>
      {pacientes.length === 0 && (
        <div className="blk">
          <h4>Nenhum paciente ainda</h4>
          <p className="hint" style={{ marginBottom: 12 }}>
            Convide um paciente. Ele recebe um link, cria a conta e aceita o compartilhamento. Depois disso, os registros
            diários dele aparecem aqui.
          </p>
          <Link href="/painel/convidar" className="primary sm">
            Convidar paciente
          </Link>
        </div>
      )}
      {pedidos.length > 0 && (
        <section className="larga pedidos">
          <h4>
            Pedidos de mudança<span className="count">{pedidos.length}</span>
          </h4>
          {pedidos.map((p) => (
            <CartaoPedido key={p.id} p={p} />
          ))}
        </section>
      )}
      {comMensagem.length > 0 && (
        <section className="blk larga">
          <h4>Mensagens não lidas</h4>
          <ListaCurta maximo={3}>
            {comMensagem.map((p) => (
              <li key={p.id}>
                <Link href={`/painel/pacientes/${p.id}/mensagens`}>
                  <b>{p.nome}</b>
                  <span className="fatos">
                    {naoLidas[p.id]} {naoLidas[p.id] === 1 ? "mensagem" : "mensagens"}
                  </span>
                </Link>
              </li>
            ))}
          </ListaCurta>
        </section>
      )}
      {pacientes.length > 0 && (
        <>
          <section className="blk larga">
            <h4>
              {!dia || dia.data === hoje ? "Hoje" : dia.itens.length === 1 ? "Próxima sessão" : "Próximas sessões"}
              {dia && <small>{dia.data === hoje ? fmt(hoje) : `${fmt(dia.data)}, ${rel(dia.data, hoje)}`}</small>}
            </h4>
            {dia ? (
              <ul className="linhas">
                {dia.itens.map((i) => (
                  <li key={`${i.linkId}-${i.tipo}`}>
                    <Link href={`/painel/pacientes/${i.linkId}`}>
                      <b className="hora">{i.hora ?? "Feita"}</b>
                      <span className="quem">
                        <b>{i.nome}</b>
                        {i.tipo === "prevista" && <small>prevista</small>}
                      </span>
                      <span className="fatos">
                        {i.tipo === "feita"
                          ? "Sessão de hoje concluída"
                          : [
                              i.ve.registros ? `Registrou ${i.registros} de ${i.dias} ${i.dias === 1 ? "dia" : "dias"}` : "Registros não compartilhados",
                              i.ve.assuntos ? assuntos(i.assuntos) : "assuntos não compartilhados",
                            ].join(" · ")}
                      </span>
                      <span className="ver">Ver resumo</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">Nenhuma sessão marcada.</p>
            )}
          </section>
          <section className="blk">
            <h4>
              Sessões desta semana
              <Link href="/painel/agenda" className="alink">
                Ver agenda
              </Link>
            </h4>
            <FaixaSemana dias={semana.dias} hoje={hoje} />
          </section>
          {olhar.length > 0 && (
            <section className="blk">
              <h4>
                Para olhar<small>{olhar.length}</small>
              </h4>
              <ListaCurta maximo={5}>
                {olhar.map((p) => (
                  <li key={p.id}>
                    <Link href={`/painel/pacientes/${p.id}${p.olhar[0].tipo === "sessao" ? "/sessoes" : ""}`}>
                      <b>{p.nome}</b>
                      <span className="fatos">{cap(p.olhar.map((m) => m.texto).join(" · "))}</span>
                    </Link>
                  </li>
                ))}
              </ListaCurta>
            </section>
          )}
        </>
      )}
      {convites.length > 0 && (
        <div className="blk">
          <h4>
            Convites pendentes<small>{convites.length}</small>
          </h4>
          <p className="hint">
            {convites.map((c) => c.patient_name).join(", ")}.{" "}
            <Link href="/painel/convidar" className="alink">
              Ver convites
            </Link>
          </p>
        </div>
      )}
      {encerrados.length > 0 && (
        <div className="blk">
          <h4>Compartilhamentos encerrados</h4>
          <p className="hint">O paciente encerrou o compartilhamento, e os registros e as mensagens dele não aparecem mais aqui.</p>
          <ul className="encerrados">
            {encerrados.map((v) => (
              <li key={v.id}>
                {v.nome}: {fmt(v.em)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
