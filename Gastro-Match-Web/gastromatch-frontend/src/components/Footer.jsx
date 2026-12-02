export default function Footer({ onOpenPrivacy, onManageData }) {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <a className="brand brand-footer" href="/">
            <img className="brand-logo" src="/gastromatch-logo.png" alt="GastroMatch" />
          </a>
          <p>Conectando pessoas a chefs e restaurantes para experiências gastronômicas autênticas.</p>
        </div>

        <div>
          <h4>Navegação</h4>
          <a href="#receitas">Explorar</a>
          <a href="#receitas">Minhas receitas</a>
          <a href="#como-funciona">Como funciona</a>
        </div>

        <div>
          <h4>Para chefs</h4>
          <a href="/">Seja um chef</a>
          <a href="/">Guia de criadores</a>
        </div>

        <div>
          <h4>Legal & Privacidade</h4>
          <a
            href="#privacidade"
            onClick={(e) => {
              e.preventDefault();
              onOpenPrivacy && onOpenPrivacy();
            }}
          >
            Política de Privacidade (LGPD)
          </a>
          <a
            href="#meus-dados"
            onClick={(e) => {
              e.preventDefault();
              onManageData();
            }}
          >
            Gerenciamento de Dados e Exclusão de Conta
          </a>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© 2026 GastroMatch. Todos os direitos reservados.</span>
        <span>Feito para quem ama cozinhar.</span>
      </div>
    </footer>
  );
}
