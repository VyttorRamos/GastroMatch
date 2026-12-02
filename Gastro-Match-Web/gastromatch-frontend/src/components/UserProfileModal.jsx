import { useState, useEffect, useRef } from "react";
import Icon from "./Icon";
import { useAuth } from "../services/AuthContext";

const DIETARY_OPTIONS = [
  "Vegetariano",
  "Vegano",
  "Sem Glúten",
  "Sem Lactose",
  "Sem Frutos do Mar",
  "Low Carb",
  "Fit / Saudável"
];

export default function UserProfileModal({ onClose, onOpenPrivacy, initialTab = "dados" }) {
  const { user, updateProfile, deleteAccount, showAlert } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab);

  // Form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // Address
  const [zipCode, setZipCode] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");

  // Preferences
  const [dietary, setDietary] = useState([]);
  const [skillLevel, setSkillLevel] = useState("Iniciante");

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Feedback states
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [searchingCep, setSearchingCep] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef(null);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      onClose();
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Erro ao excluir conta." });
      showAlert && showAlert(err.message || "Erro ao excluir conta.", "error");
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!message.text) return;
    const timer = setTimeout(() => {
      setMessage({ type: "", text: "" });
    }, 2600);
    return () => clearTimeout(timer);
  }, [message]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "Por favor, selecione um arquivo de imagem (PNG, JPG, WebP)." });
      showAlert && showAlert("Por favor, selecione um arquivo de imagem (PNG, JPG, WebP).", "error");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage({ type: "error", text: "A foto selecionada ultrapassa 10MB." });
      showAlert && showAlert("A foto selecionada ultrapassa o limite de 10MB.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        const MAX_DIM = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
        setAvatarUrl(dataUrl);
        try {
          await updateProfile({
            name: name || user?.name,
            avatarUrl: dataUrl,
            phone,
            city,
            state
          });
        } catch {
          // ignore
        }
        setMessage({ type: "success", text: "A imagem de perfil foi trocada com sucesso!" });
        showAlert && showAlert("A imagem de perfil foi trocada com sucesso!", "success");
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.profile?.phone || "");
      setAvatarUrl(user.avatarUrl || "");
      setCity(user.profile?.city || "");
      setState(user.profile?.state || "");

      const prefs = user.profile?.preferences || {};
      if (Array.isArray(prefs.dietary)) setDietary(prefs.dietary);
      if (prefs.skillLevel) setSkillLevel(prefs.skillLevel);

      const addr = prefs.address || {};
      setZipCode(addr.zipCode || "");
      setStreet(addr.street || "");
      setNumber(addr.number || "");
      setComplement(addr.complement || "");
      setNeighborhood(addr.neighborhood || "");
      if (addr.city) setCity(addr.city);
      if (addr.state) setState(addr.state);
    }
  }, [user]);

  const handleToggleDietary = (item) => {
    setDietary((prev) => {
      const exists = prev.includes(item);
      showAlert &&
        showAlert(
          exists
            ? `Preferência "${item}" removida.`
            : `Preferência "${item}" adicionada!`,
          exists ? "info" : "success"
        );
      return exists ? prev.filter((d) => d !== item) : [...prev, item];
    });
  };

  const handleSearchCep = async () => {
    const cleanCep = zipCode.replace(/\D/g, "");
    if (cleanCep.length !== 8) {
      setMessage({ type: "error", text: "Digite um CEP válido com 8 dígitos." });
      showAlert && showAlert("Digite um CEP válido com 8 dígitos.", "error");
      return;
    }

    setSearchingCep(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await res.json();
      if (data.erro) {
        setMessage({ type: "error", text: "CEP não encontrado. Preencha manualmente." });
        showAlert && showAlert("CEP não encontrado. Preencha o endereço manualmente.", "warning");
      } else {
        setStreet(data.logradouro || "");
        setNeighborhood(data.bairro || "");
        setCity(data.localidade || "");
        setState(data.uf || "");
        setMessage({ type: "success", text: "Endereço localizado com sucesso!" });
        showAlert && showAlert("Endereço localizado pelo CEP com sucesso!", "success");
      }
    } catch {
      setMessage({ type: "error", text: "Não foi possível consultar o CEP automaticamente." });
      showAlert && showAlert("Não foi possível consultar o CEP automaticamente.", "error");
    } finally {
      setSearchingCep(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (newPassword) {
      if (newPassword.length < 6) {
        setMessage({ type: "error", text: "A nova senha deve ter no mínimo 6 dígitos." });
        showAlert && showAlert("A nova senha deve ter no mínimo 6 dígitos.", "error");
        return;
      }
      if (newPassword !== confirmPassword) {
        setMessage({ type: "error", text: "A confirmação da nova senha não confere." });
        showAlert && showAlert("A confirmação da nova senha não confere.", "error");
        return;
      }
      if (!currentPassword) {
        setMessage({ type: "error", text: "Informe a senha atual para confirmar a alteração." });
        showAlert && showAlert("Informe a senha atual para confirmar a alteração.", "error");
        return;
      }
    }

    setLoading(true);

    try {
      const payload = {
        name,
        avatarUrl,
        phone,
        city,
        state,
        country: "Brasil",
        preferences: {
          dietary,
          skillLevel,
          address: {
            zipCode,
            street,
            number,
            complement,
            neighborhood,
            city,
            state
          }
        },
        ...(newPassword ? { currentPassword, newPassword } : {})
      };

      await updateProfile(payload);
      const msgText = newPassword
        ? "Senha e dados do perfil atualizados com sucesso!"
        : "Alterações do perfil salvas com sucesso!";
      setMessage({ type: "success", text: msgText });
      showAlert && showAlert(msgText, "success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Erro ao salvar perfil." });
      showAlert && showAlert(err.message || "Erro ao salvar perfil.", "error");
    } finally {
      setLoading(false);
    }
  };

  const isChef = user?.role === "CHEF" || Boolean(user?.chef);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content profile-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Fechar">
          <Icon name="x" size={18} />
        </button>

        {/* Header do Perfil */}
        <div className="profile-modal-header">
          <div className="profile-avatar-display">
            {avatarUrl ? (
              <img src={avatarUrl} alt={name} className="profile-avatar-img" />
            ) : (
              <div className="profile-avatar-fallback">
                {name ? name.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            <span className="profile-badge-role">
              {isChef ? "CHEF" : "CLIENTE"}
            </span>
          </div>

          <div className="profile-title-col">
            <h2>{name || "Meu Perfil"}</h2>
            <p className="profile-email-sub">{user?.email}</p>
            <div className="profile-tags-summary">
              {isChef ? (
                <span className="tag-pill orange"><Icon name="chef" size={13} /> Chef & Restaurante Parceiro</span>
              ) : (
                <span className="tag-pill green"><Icon name="shieldCheck" size={13} /> Consumidor GastroMatch</span>
              )}
              {city && state && (
                <span className="tag-pill gray"><Icon name="mapPin" size={13} /> {city}, {state}</span>
              )}
            </div>
          </div>
        </div>

        {/* Abas */}
        <div className="profile-modal-tabs">
          <button
            type="button"
            className={activeTab === "dados" ? "active" : ""}
            onClick={() => setActiveTab("dados")}
          >
            <Icon name="fileText" size={15} /> Dados Pessoais
          </button>
          <button
            type="button"
            className={activeTab === "endereco" ? "active" : ""}
            onClick={() => setActiveTab("endereco")}
          >
            <Icon name="mapPin" size={15} /> Endereço dos Kits
          </button>
          <button
            type="button"
            className={activeTab === "preferencias" ? "active" : ""}
            onClick={() => setActiveTab("preferencias")}
          >
            <Icon name="heart" size={15} /> Preferências & Dieta
          </button>
          <button
            type="button"
            className={activeTab === "seguranca" ? "active" : ""}
            onClick={() => setActiveTab("seguranca")}
          >
            <Icon name="shieldCheck" size={15} /> Segurança
          </button>
          <button
            type="button"
            className={activeTab === "privacidade" ? "active" : ""}
            onClick={() => setActiveTab("privacidade")}
          >
            <Icon name="lock" size={15} /> Privacidade & Dados
          </button>
        </div>

        {/* Mensagem de Feedback */}
        {message.text && (
          <div className={`profile-alert ${message.type}`}>
            <Icon name={message.type === "success" ? "check" : "x"} size={16} />
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="profile-modal-body">
          {/* ABA 1: DADOS PESSOAIS */}
          {activeTab === "dados" && (
            <div className="profile-tab-section">
              <div className="form-grid-2">
                <label className="form-field">
                  <span>Nome Completo *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                  />
                </label>

                <label className="form-field">
                  <span>Telefone / WhatsApp</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(48) 99999-9999"
                  />
                </label>
              </div>

              <label className="form-field">
                <span>E-mail da Conta (Não editável)</span>
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="input-disabled"
                />
              </label>

              <div className="avatar-upload-zone">
                <span className="avatar-upload-title">Foto de Perfil (Upload)</span>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  style={{ display: "none" }}
                  onChange={handleFileUpload}
                />

                <div className="avatar-upload-content-box">
                  <div className="avatar-upload-preview-box">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={name || "Avatar"} className="avatar-upload-img" />
                    ) : (
                      <div className="avatar-upload-placeholder">
                        <Icon name="chef" size={34} />
                      </div>
                    )}
                  </div>

                  <div className="avatar-upload-controls">
                    <button
                      type="button"
                      className="button button-orange avatar-btn-upload"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Icon name="arrow" size={16} /> Escolher Foto do Computador
                    </button>

                    {avatarUrl && (
                      <button
                        type="button"
                        className="button button-outline button-small btn-remove-photo"
                        onClick={async () => {
                          setAvatarUrl("");
                          try {
                            await updateProfile({
                              name: name || user?.name,
                              avatarUrl: "",
                              phone,
                              city,
                              state
                            });
                          } catch {
                            // ignore
                          }
                          setMessage({ type: "info", text: "A imagem de perfil foi removida." });
                          showAlert && showAlert("A imagem de perfil foi removida.", "info");
                        }}
                      >
                        <Icon name="x" size={14} /> Remover Foto
                      </button>
                    )}

                    <span className="avatar-upload-hint">
                      Formatos aceitos: JPG, PNG, WebP (máx. 10MB). A foto será redimensionada e ajustada automaticamente.
                    </span>
                  </div>
                </div>

                <div className="custom-avatar-url-toggle">
                  <label className="form-field" style={{ marginBottom: 0 }}>
                    <span>Ou informe a URL direta de uma foto:</span>
                    <input
                      type="url"
                      placeholder="https://exemplo.com/minha-foto.jpg"
                      value={avatarUrl.startsWith("data:") ? "" : avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ABA 2: ENDEREÇO DE ENTREGA */}
          {activeTab === "endereco" && (
            <div className="profile-tab-section">
              <p className="tab-helper-text">
                Cadastre seu endereço para que possamos calcular automaticamente o frete refrigerado e tempo de entrega dos kits de ingredientes frescos.
              </p>

              <div className="cep-search-row">
                <label className="form-field" style={{ flex: 1 }}>
                  <span>CEP</span>
                  <input
                    type="text"
                    placeholder="Ex: 88010-000"
                    maxLength={9}
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="button button-small button-outline btn-search-cep"
                  disabled={searchingCep}
                  onClick={handleSearchCep}
                >
                  <Icon name="search" size={14} /> {searchingCep ? "Buscando..." : "Buscar CEP"}
                </button>
              </div>

              <div className="form-grid-3">
                <label className="form-field" style={{ gridColumn: "span 2" }}>
                  <span>Logradouro (Rua, Avenida)</span>
                  <input
                    type="text"
                    placeholder="Ex: Av. Beira Mar Norte"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                  />
                </label>

                <label className="form-field">
                  <span>Número</span>
                  <input
                    type="text"
                    placeholder="Ex: 1200"
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                  />
                </label>
              </div>

              <div className="form-grid-3">
                <label className="form-field">
                  <span>Complemento</span>
                  <input
                    type="text"
                    placeholder="Apto 402, Bloco B"
                    value={complement}
                    onChange={(e) => setComplement(e.target.value)}
                  />
                </label>

                <label className="form-field">
                  <span>Bairro</span>
                  <input
                    type="text"
                    placeholder="Ex: Centro"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                  />
                </label>

                <label className="form-field">
                  <span>Cidade / UF</span>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <input
                      type="text"
                      placeholder="Cidade"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      style={{ flex: 3 }}
                    />
                    <input
                      type="text"
                      placeholder="UF"
                      maxLength={2}
                      value={state}
                      onChange={(e) => setState(e.target.value.toUpperCase())}
                      style={{ flex: 1, textAlign: "center" }}
                    />
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* ABA 3: PREFERÊNCIAS & DIETA */}
          {activeTab === "preferencias" && (
            <div className="profile-tab-section">
              <p className="tab-helper-text">
                Selecione suas preferências e restrições para destacarmos as receitas e kits ideais para o seu paladar e estilo de vida.
              </p>

              <div className="dietary-selector-block">
                <span>Restrições e Estilos Alimentares:</span>
                <div className="dietary-chips-grid">
                  {DIETARY_OPTIONS.map((opt) => {
                    const isSelected = dietary.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={`dietary-chip-btn ${isSelected ? "selected" : ""}`}
                        onClick={() => handleToggleDietary(opt)}
                      >
                        <Icon name={isSelected ? "check" : "heart"} size={14} />
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="skill-level-block">
                <span>Seu nível de experiência na cozinha:</span>
                <div className="skill-radios-row">
                  {["Iniciante", "Intermediário", "Avançado"].map((lvl) => (
                    <label key={lvl} className={`skill-card-radio ${skillLevel === lvl ? "active" : ""}`}>
                      <input
                        type="radio"
                        name="skillLevel"
                        value={lvl}
                        checked={skillLevel === lvl}
                        onChange={(e) => {
                          setSkillLevel(e.target.value);
                          showAlert &&
                            showAlert(
                              `Nível de experiência alterado para "${e.target.value}"!`,
                              "info"
                            );
                        }}
                      />
                      <strong>{lvl}</strong>
                      <small>
                        {lvl === "Iniciante" && "Prefiro receitas simples com videoaulas guiadas."}
                        {lvl === "Intermediário" && "Já domino técnicas e gosto de testar sabores."}
                        {lvl === "Avançado" && "Procuro pratos autorais de alta gastronomia."}
                      </small>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: SEGURANÇA */}
          {activeTab === "seguranca" && (
            <div className="profile-tab-section">
              <p className="tab-helper-text">
                Para alterar sua senha, preencha sua senha atual e escolha uma nova senha de no mínimo 6 dígitos.
              </p>

              <label className="form-field">
                <span>Senha Atual</span>
                <input
                  type="password"
                  placeholder="Sua senha atual"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </label>

              <div className="form-grid-2">
                <label className="form-field">
                  <span>Nova Senha</span>
                  <input
                    type="password"
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </label>

                <label className="form-field">
                  <span>Confirmar Nova Senha</span>
                  <input
                    type="password"
                    placeholder="Repita a nova senha"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </label>
              </div>
            </div>
          )}

          {/* ABA 5: PRIVACIDADE & GERENCIAMENTO DE DADOS (LGPD) */}
          {activeTab === "privacidade" && (
            <div className="profile-tab-section privacy-profile-section">
              <div className="privacy-summary-card">
                <h4>
                  <Icon name="shieldCheck" size={18} /> Seus Dados e Direitos sob a LGPD
                </h4>
                <p>
                  O GastroMatch respeita a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
                  Abaixo você pode auditar as categorias de dados pessoais mantidas em sua conta:
                </p>
                <div className="privacy-data-list">
                  <div className="privacy-data-chip">
                    <Icon name="fileText" size={14} /> <span><strong>Nome:</strong> {name || user?.name || "Não informado"}</span>
                  </div>
                  <div className="privacy-data-chip">
                    <Icon name="fileText" size={14} /> <span><strong>E-mail:</strong> {user?.email}</span>
                  </div>
                  <div className="privacy-data-chip">
                    <Icon name="fileText" size={14} /> <span><strong>Telefone:</strong> {phone || "Não cadastrado"}</span>
                  </div>
                  <div className="privacy-data-chip">
                    <Icon name="mapPin" size={14} /> <span><strong>Localidade:</strong> {city ? `${city}/${state || ""}` : "Não informada"}</span>
                  </div>
                </div>

                {onOpenPrivacy && (
                  <button
                    type="button"
                    className="button button-small button-outline"
                    onClick={onOpenPrivacy}
                  >
                    <Icon name="fileText" size={14} /> Ler Política de Privacidade Completa
                  </button>
                )}
              </div>

              <div className="privacy-danger-zone">
                <h4>
                  <Icon name="trash" size={18} /> Exclusão Definitiva de Dados (Direito ao Esquecimento)
                </h4>
                <p>
                  Em conformidade com o Artigo 18 da LGPD e as diretrizes de contas da App Store e Google Play,
                  você tem o direito de solicitar a eliminação imediata e permanente de sua conta e dados pessoais.
                  Esta ação não pode ser desfeita: suas compras digitais, avaliações, preferências e histórico serão expurgados ou anonimizados.
                </p>

                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    className="btn-delete-account"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <Icon name="trash" size={16} /> Excluir Minha Conta e Dados Pessoais
                  </button>
                ) : (
                  <div className="delete-confirmation-box">
                    <p>
                      ⚠️ <strong>Atenção:</strong> Tem certeza de que deseja excluir permanentemente sua conta e todos os dados associados?
                    </p>
                    <div className="delete-confirmation-actions">
                      <button
                        type="button"
                        className="button button-small button-outline"
                        onClick={() => setShowDeleteConfirm(false)}
                        disabled={deleting}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="btn-delete-account"
                        onClick={handleDeleteAccount}
                        disabled={deleting}
                      >
                        <Icon name="trash" size={15} /> {deleting ? "Excluindo..." : "Sim, Excluir Definitivamente"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Rodapé de Ações */}
          <div className="profile-modal-footer">
            <button type="button" className="button button-outline" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="button button-orange">
              <Icon name="check" size={17} /> {loading ? "Salvando..." : "Salvar Alterações do Perfil"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
