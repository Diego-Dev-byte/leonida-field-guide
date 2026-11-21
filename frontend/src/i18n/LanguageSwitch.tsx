import { Languages } from 'lucide-react';
import { setLanguage, useLanguage } from './locale';

export default function LanguageSwitch() {
  const language = useLanguage();
  return <button type="button" className="language-switch" data-no-translate aria-label={language === 'pt' ? 'Switch to English' : 'Mudar para português'} title={language === 'pt' ? 'Read this site in English' : 'Ler este site em português'} onClick={() => setLanguage(language === 'pt' ? 'en' : 'pt')}>
    <Languages size={17}/><span data-no-translate>{language === 'pt' ? 'English' : 'Português'}</span>
  </button>;
}
