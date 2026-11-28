import { useI18n } from '../i18n.js';

/** Brand and privacy note. */
export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="site-footer theme-dark">
      <p>
        <strong>PromptForge by Prithv-E</strong>, {t('footer.text')}
      </p>
    </footer>
  );
}
