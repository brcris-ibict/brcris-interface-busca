import { useTranslation } from "next-i18next";
import { useRouter } from "next/router";
import { useRef, useState } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import { alertService } from "../services/AlertService";
import MailService from "../services/MailService";
import style from "../styles/Form.module.css";
import Loader from "./Loader";

function ContactForm() {
  const { locale } = useRouter();
  const { t } = useTranslation("common");

  // A mensagem de resultado fica na tela até a pessoa fechar (ou sair da
  // página): fechar sozinha em 5 s poderia sumir antes de ser lida.
  const options = {
    autoClose: false,
    keepAfterRouteChange: false,
  };

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setLoading] = useState(false);
  const [captchaCode, setCaptchaCode] = useState("");
  const recaptchaRef = useRef(null);
  // Envio em andamento. É um ref (e não estado) para barrar na hora um
  // segundo Enter, antes de o React desenhar a tela de novo.
  const sendingRef = useRef(false);

  const handleSubmit = async (event: any) => {
    event.preventDefault();
    // Um segundo envio usaria o mesmo captcha: a API recusa e a tela
    // mostraria "enviada" e "erro" ao mesmo tempo.
    if (!captchaCode || sendingRef.current) {
      return;
    }
    sendingRef.current = true;
    const data = {
      type: "contact",
      name,
      email,
      description: message,
      captcha: captchaCode,
    };

    alertService.clear();
    try {
      setLoading(true);
      const response = await MailService(JSON.stringify(data));
      setLoading(false);
      if (response.status === 200) {
        setName("");
        setEmail("");
        setMessage("");
        alertService.success(t("Mail sent success"), options);
      } else {
        alertService.error(t("Mail sent error"), options);
      }
    } catch {
      alertService.error(t("Mail sent error"), options);
    } finally {
      sendingRef.current = false;
      setCaptchaCode("");
      // @ts-expect-error
      recaptchaRef.current.reset();
      setLoading(false);
    }
  };

  const onReCAPTCHAChange = async (value: string) => {
    setCaptchaCode(value);
  };

  const PUBLIC_RECAPTCHA_SITE_KEY = process.env.PUBLIC_RECAPTCHA_SITE_KEY || "";
  // captchaCode vira null quando o captcha expira (react-google-recaptcha).
  const canSubmit =
    Boolean(captchaCode) &&
    name !== "" &&
    email !== "" &&
    message !== "" &&
    !isLoading;

  return (
    <div>
      {isLoading ? <Loader /> : ""}
      {/* Região viva que fica sempre na página (vazia fora do envio): o leitor
          de tela só anuncia o texto que entra numa região que já existia. */}
      <div className="visually-hidden" role="status" aria-live="polite">
        {isLoading ? t("Sending message...") : ""}
      </div>
      <div className={style.contact}>
        <form
          onSubmit={(event) => {
            handleSubmit(event);
          }}
        >
          <div className="col-sm-12">
            <label htmlFor="contact-name" className={style.fieldLabel}>
              {t("Name")}
            </label>
            <input
              id="contact-name"
              name="name"
              className="form-control search-box"
              type="text"
              required
              value={name}
              onChange={(event) => {
                setName(event.target.value);
              }}
            />
          </div>

          <div className="col-sm-12 my-3">
            <label htmlFor="contact-email" className={style.fieldLabel}>
              {t("Email")}
            </label>
            <input
              id="contact-email"
              name="email"
              className="form-control search-box"
              type="email"
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
            />
          </div>

          <div className="col-sm-12">
            <label htmlFor="contact-message" className={style.fieldLabel}>
              {t("Message")}
            </label>
            <textarea
              id="contact-message"
              name="message"
              className="form-control search-box"
              rows={6}
              required
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
              }}
            />
          </div>

          <div className={`${style.submitActions} submit-btn col-sm-12 mt-2 d-flex justify-content-between align-items-center`}>
            {/* @ts-ignore */}
            <ReCAPTCHA
              size="normal"
              ref={recaptchaRef}
              sitekey={PUBLIC_RECAPTCHA_SITE_KEY}
              hl={locale === "pt-BR" ? "pt-BR" : "en"}
              onChange={onReCAPTCHAChange}
            />
            {/* aria-disabled em vez de disabled: o botão continua recebendo
                foco. Com disabled, o foco saía do botão quando ele desativava
                depois do envio e caía no início da página. */}
            <button
              aria-disabled={!canSubmit || undefined}
              onClick={(event) => {
                if (!canSubmit) {
                  event.preventDefault();
                }
              }}
              className={`${style.submitButton} btn btn-primary px-4 py-2${canSubmit ? "" : " disabled"}`}
              type="submit"
            >
              {t("Submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ContactForm;
