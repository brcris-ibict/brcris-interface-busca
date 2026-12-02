/* eslint-disable react-hooks/exhaustive-deps */
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";

import { AlertType, alertService } from "../services/AlertService";

export { Alert };

// Elementos que podem receber o foco pelo teclado.
const FOCUSABLE_SELECTOR =
  'a[href], button, input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])';

Alert.propTypes = {
  id: PropTypes.string,
  fade: PropTypes.bool,
};

Alert.defaultProps = {
  id: "default-alert",
  fade: true,
};

function Alert({ id, fade }: any) {
  const mounted = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { t } = useTranslation("common");
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    mounted.current = true;

    // subscribe to new alert notifications
    const subscription = alertService.onAlert(id).subscribe((alert: any) => {
      // clear alerts when an empty alert is received
      if (!alert.message) {
        setAlerts((alerts) => {
          // filter out alerts without 'keepAfterRouteChange' flag
          // @ts-expect-error
          const filteredAlerts = alerts.filter((x) => x.keepAfterRouteChange);

          // remove 'keepAfterRouteChange' flag on the rest
          return omit(filteredAlerts, "keepAfterRouteChange");
        });
      } else {
        // add alert to array with unique id
        alert.itemId = Math.random();
        // @ts-expect-error
        setAlerts((alerts) => [...alerts, alert]);

        // auto close alert if required
        if (alert.autoClose) {
          setTimeout(() => removeAlert(alert), 5000);
        }
      }
    });

    // clear alerts on location change
    const clearAlerts = () => alertService.clear(id);
    router.events.on("routeChangeStart", clearAlerts);

    // clean up function that runs when the component unmounts
    return () => {
      mounted.current = false;

      // unsubscribe to avoid memory leaks
      subscription.unsubscribe();
      router.events.off("routeChangeStart", clearAlerts);
    };
  }, []);

  function omit(arr: any, key: any) {
    return arr.map((obj: any) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { [key]: omitted, ...rest } = obj;
      return rest;
    });
  }

  // Se o foco está no alerta que vai sair (a pessoa apertou "Fechar"), passa
  // o foco para o próximo controle depois dele, dentro do mesmo modal quando
  // houver. Sem isso o foco cai no início da página.
  function moveFocusOutOf(alert: any) {
    const element = containerRef.current?.querySelector(
      `[data-alert-id="${alert.itemId}"]`,
    );
    if (!element || !element.contains(document.activeElement)) return;

    const scope = element.closest('[role="dialog"], .modal') ?? document.body;
    const candidates = scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    for (const candidate of Array.from(candidates)) {
      const isAfter =
        element.compareDocumentPosition(candidate) &
        Node.DOCUMENT_POSITION_FOLLOWING;
      if (!isAfter || element.contains(candidate) || candidate.tabIndex < 0) {
        continue;
      }
      candidate.focus();
      if (document.activeElement === candidate) return;
    }
  }

  function removeAlert(alert: any) {
    if (!mounted.current) return;

    moveFocusOutOf(alert);

    if (fade) {
      // fade out alert
      setAlerts((alerts: any) =>
        alerts.map((x: any) =>
          x.itemId === alert.itemId ? { ...x, fade: true } : x,
        ),
      );

      // remove alert after faded out
      setTimeout(() => {
        // @ts-expect-error
        setAlerts((alerts) => alerts.filter((x) => x.itemId !== alert.itemId));
      }, 250);
    } else {
      // remove alert
      // @ts-expect-error
      setAlerts((alerts) => alerts.filter((x) => x.itemId !== alert.itemId));
    }
  }

  function cssClasses(alert: any) {
    if (!alert) return;

    const classes = ["alert", "alert-dismissible"];

    const alertTypeClass = {
      [AlertType.Success]: "alert-success",
      [AlertType.Error]: "alert-danger",
      [AlertType.Info]: "alert-info",
      [AlertType.Warning]: "alert-warning",
    };

    classes.push(alertTypeClass[alert.type]);

    if (alert.fade) {
      classes.push("fade");
    }

    return classes.join(" ");
  }

  type Alert = {
    message: string;
    type: string;
  };

  // A região viva fica sempre no DOM (mesmo vazia) para o leitor de tela
  // anunciar a mensagem quando ela é inserida. Erros usam role="alert"
  // (anúncio imediato); as demais mensagens usam role="status".
  return (
    <div
      ref={containerRef}
      className={alerts.length ? "alert-container" : undefined}
    >
      <div
        className="alert-region"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {alerts
          .filter((alert: Alert) => alert.type !== AlertType.Error)
          .map((alert: Alert) => renderAlert(alert))}
      </div>
      <div
        className="alert-region"
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
      >
        {alerts
          .filter((alert: Alert) => alert.type === AlertType.Error)
          .map((alert: Alert) => renderAlert(alert))}
      </div>
    </div>
  );

  function renderAlert(alert: any) {
    return (
      <div
        key={alert.itemId ?? alert.message}
        data-alert-id={alert.itemId}
        className={cssClasses(alert)}
      >
        <div dangerouslySetInnerHTML={{ __html: alert.message }}></div>
        <button
          type="button"
          className="btn-close"
          aria-label={t("Close")}
          onClick={() => removeAlert(alert)}
        ></button>
      </div>
    );
  }
}
