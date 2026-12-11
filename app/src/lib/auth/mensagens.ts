// Erros do Supabase Auth em português. Nunca repassar a mensagem original nem dados digitados.
const porCodigo: Record<string, string> = {
  invalid_credentials: "E-mail ou senha não conferem.",
  email_not_confirmed: "Confirme seu e-mail antes de entrar. Procure a mensagem que enviamos.",
  user_already_exists: "Já existe uma conta com este e-mail. Entre com sua senha ou com um código.",
  email_exists: "Já existe uma conta com este e-mail. Entre com sua senha ou com um código.",
  weak_password: "Senha fraca. Use pelo menos 8 caracteres.",
  email_address_invalid: "Este e-mail não parece válido.",
  otp_expired: "Código expirado ou incorreto. Peça um novo.",
  over_email_send_rate_limit: "Muitos e-mails em pouco tempo. Espere alguns minutos e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Espere alguns minutos e tente de novo.",
  signup_disabled: "Cadastro fechado no momento.",
};

export function mensagemDeErro(codigo: string | undefined) {
  return (codigo && porCodigo[codigo]) || "Não deu certo. Tente de novo em instantes.";
}
