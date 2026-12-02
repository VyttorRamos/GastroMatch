import Icon from "./Icon";

export default function PrivacyPolicyModal({ isOpen, onClose, onManageData }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="privacy-title">
      <div className="modal-content privacy-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Fechar Política de Privacidade">
          <Icon name="x" size={18} />
        </button>

        <div className="privacy-header">
          <div className="privacy-badge">
            <Icon name="shieldCheck" size={18} />
            <span>LGPD • Lei nº 13.709/2018</span>
          </div>
          <h2 id="privacy-title">Política de Privacidade & Gestão de Dados</h2>
          <p className="privacy-subtitle">
            Transparência, controle e segurança sobre os seus dados na plataforma GastroMatch.
          </p>
          <small className="privacy-updated">Última atualização: Outubro de 2026 • Versão 1.1</small>
        </div>

        <div className="privacy-body">
          <section className="privacy-section">
            <h3>1. Compromisso com a sua Privacidade</h3>
            <p>
              O <strong>GastroMatch</strong> preza pelo respeito à sua privacidade e pela total segurança dos seus dados pessoais.
              Esta política estabelece como coletamos, tratamos, armazenamos e protegemos suas informações ao utilizar nossos serviços Web e Mobile,
              em estrita conformidade com a <strong>Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018)</strong> e as diretrizes globais
              de privacidade (incluindo as diretrizes da Apple App Store e Google Play).
            </p>
          </section>

          <section className="privacy-section">
            <h3>2. Quais Dados Coletamos</h3>
            <ul>
              <li><strong>Dados Cadastrais de Acesso:</strong> Nome completo, endereço de e-mail e credenciais protegidas por hash irreversível (bcrypt).</li>
              <li><strong>Dados de Entrega (Kits de Ingredientes):</strong> CEP, logradouro, número, complemento, bairro, cidade, estado e telefone para contato do entregador refrigerado.</li>
              <li><strong>Preferências Gastronômicas & Dieta:</strong> Restrições alimentares (ex.: vegetariano, sem glúten, sem lactose) e nível de experiência culinária para personalização de receitas.</li>
              <li><strong>Histórico Transacional:</strong> Pedidos realizados, receitas adquiridas, status de pagamento e comprovantes PIX. <em>Nota: Não armazenamos dados de cartões de crédito em servidores próprios.</em></li>
              <li><strong>Interações & Conteúdo:</strong> Avaliações, notas e receitas salvas como favoritas.</li>
            </ul>
          </section>

          <section className="privacy-section">
            <h3>3. Finalidades e Bases Legais do Tratamento</h3>
            <p>Seus dados são tratados estritamente para as seguintes finalidades legítimas:</p>
            <ul>
              <li><strong>Execução de Contrato:</strong> Viabilizar o acesso às receitas digitais e a remessa dos kits de insumos frescos pré-medidos.</li>
              <li><strong>Segurança & Autenticação:</strong> Autenticação por token JWT e prevenção a fraudes em pagamentos.</li>
              <li><strong>Melhoria Contínua:</strong> Adequar as sugestões de receitas e tempos de preparo ao perfil do usuário.</li>
            </ul>
          </section>

          <section className="privacy-section">
            <h3>4. Compartilhamento Responsável de Dados</h3>
            <p>
              O GastroMatch não comercializa seus dados pessoais. O compartilhamento ocorre exclusivamente com:
            </p>
            <ul>
              <li><strong>Chefs e Restaurantes Parceiros:</strong> Apenas os dados estritamente necessários para a montagem e entrega dos kits físicos de ingredientes.</li>
              <li><strong>Serviços de Logística e Frete:</strong> Endereço de entrega para o cálculo de frete e roteirização.</li>
              <li><strong>Obrigações Legais:</strong> Atendimento a exigências fiscais e regulatórias vigentes no Brasil.</li>
            </ul>
          </section>

          <section className="privacy-section">
            <h3>5. Seus Direitos como Titular (Art. 18 da LGPD)</h3>
            <p>Você é titular dos seus dados e tem pleno direito de:</p>
            <ul>
              <li><strong>Confirmar e Acessar:</strong> Consultar todos os dados cadastrais mantidos pelo sistema no menu <em>Meu Perfil</em>.</li>
              <li><strong>Corrigir e Atualizar:</strong> Retificar dados incompletos, inexatos ou desatualizados a qualquer momento.</li>
              <li><strong>Eliminação e Direito ao Esquecimento:</strong> Solicitar a exclusão definitiva e permanente da sua conta e de todos os dados pessoais associados.</li>
              <li><strong>Revogação do Consentimento:</strong> Desvincular preferências ou cancelar sua conta quando desejar.</li>
            </ul>
          </section>

          <section className="privacy-section privacy-highlight-box">
            <h3>6. Como Excluir seus Dados Pessoais</h3>
            <p>
              Oferecemos um mecanismo simples, direto e autoatendimento para exclusão completa da sua conta:
            </p>
            <ol>
              <li>Acesse o menu <strong>Meu Perfil</strong> na barra superior ou na aba de perfil do aplicativo mobile.</li>
              <li>Abra a aba <strong>Privacidade & Dados</strong>.</li>
              <li>Clique no botão <strong>Excluir Minha Conta e Dados Pessoais</strong> e confirme a ação.</li>
            </ol>
            <p>
              Ao confirmar a exclusão, todos os seus dados cadastrais, preferências, favoritos e avaliações serão
              imediatamente eliminados ou anonimizados em caráter definitivo e irreversível.
            </p>
            <p>
              Dúvidas ou solicitações diretas ao nosso Encarregado de Proteção de Dados (DPO) podem ser encaminhadas para:{" "}
              <a href="mailto:privacidade@gastromatch.com" className="privacy-link">privacidade@gastromatch.com</a>.
            </p>
          </section>
        </div>

        <div className="privacy-footer">
          <button type="button" className="privacy-action privacy-action-secondary" onClick={onClose}>
            Fechar
          </button>
          <button type="button" className="privacy-action privacy-action-primary" onClick={onManageData}>
            <Icon name="lock" size={16} /> Gerenciar meus dados
          </button>
        </div>
      </div>
    </div>
  );
}
