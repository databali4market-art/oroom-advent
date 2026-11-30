import { ArrowLeft } from 'lucide-react';
import { CONTACT, OPERATOR, PRIVACY_GENERAL_URL, SHOP } from '../config';
import { Logo } from './Decor';

/** Zásady ochrany osobních údajů adventního kalendáře: /?zasady */
export function Policy() {
  return (
    <main className="policy wrap">
      <div className="policy-card">
        <a href="./" className="policy-back"><ArrowLeft size={14} /> Zpět na kalendář</a>
        <Logo />
        <h1>Zásady ochrany osobních údajů adventního kalendáře</h1>
        <p className="muted">Tyto zásady doplňují <a href={PRIVACY_GENERAL_URL} target="_blank" rel="noopener">obecné zásady ochrany osobních údajů OROOM</a> a týkají se výhradně adventního kalendáře.</p>

        <h2>I. Správce osobních údajů</h2>
        <p>Správcem je společnost {OPERATOR.name}, sídlem {OPERATOR.address}, IČ {OPERATOR.ico}, DIČ {OPERATOR.dic}, provozovatel OROOM Brno (dále jen Správce). Kontakt: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>, <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}>{CONTACT.phone}</a>.</p>

        <h2>II. Jaké údaje zpracováváme</h2>
        <ul>
          <li><b>Údaje z přihlášení:</b> e-mailová adresa a technický identifikátor uživatele, při přihlášení přes Google i jméno z vašeho účtu Google. Přihlásit se lze také odkazem zaslaným na e-mail, v tom případě ukládáme jen e-mail. Heslo ani jiné údaje z Google účtu nezískáváme.</li>
          <li><b>Postup v kalendáři:</b> která okénka jste otevřeli a kdy.</li>
          <li><b>Souhlas s novinkami:</b> zda jste souhlas udělili nebo odvolali, datum a znění souhlasu.</li>
          <li><b>Technické údaje</b> (např. IP adresa) zaznamenává poskytovatel hostingu při návštěvě webu.</li>
          <li><b>Souhrnné statistiky návštěvnosti</b> (otevřená okénka, dokončené kvízy, kliknutí na tlačítka), pouze pokud k tomu dáte souhlas s cookies.</li>
        </ul>
        <p><b>Neukládáme:</b> odpovědi z kvízů a her. Zůstávají jen ve vašem zařízení a nikam se neodesílají ani nepředávají reklamním systémům. Kalendář nevyžaduje žádnou platbu ani registraci kromě přihlášení (přes Google nebo odkazem v e-mailu).</p>

        <h2>III. Účely a právní základy</h2>
        <ul>
          <li><b>Provoz kalendáře a uložení postupu</b> (aby okénka zůstala otevřená na všech vašich zařízeních): oprávněný zájem Správce na provozu služby, kterou jste si vyžádali (čl. 6 odst. 1 písm. f GDPR).</li>
          <li><b>Zasílání novinek a nabídek e-mailem:</b> váš souhlas (čl. 6 odst. 1 písm. a GDPR). Je dobrovolný a můžete ho kdykoli odvolat.</li>
          <li><b>Měření návštěvnosti (Google Analytics):</b> váš souhlas s cookies.</li>
        </ul>

        <h2>IV. Komu údaje předáváme</h2>
        <p>Údaje zpracovává společnost Google (Firebase Authentication včetně rozeslání přihlašovacích e-mailů, Cloud Firestore, Firebase Hosting a po vašem souhlasu Google Analytics) jako náš zpracovatel. Může jít o předání údajů mimo EU, které je zajištěno standardními smluvními doložkami nebo rozhodnutím o odpovídající ochraně. Pokud jste udělili souhlas s novinkami, může váš e-mail zpracovávat též poskytovatel nástroje pro rozesílku newsletteru. Údaje dále neprodáváme ani nepředáváme.</p>

        <h2>V. Jak dlouho údaje uchováváme</h2>
        <ul>
          <li>Údaje z kalendáře (přihlášení a postup) nejdéle do 31. 3. 2027, poté je smažeme.</li>
          <li>Kontakty se souhlasem s novinkami do odvolání souhlasu.</li>
          <li>Statistiky návštěvnosti v souhrnné podobě podle nastavení Google Analytics.</li>
        </ul>

        <h2>VI. Cookies a úložiště v prohlížeči</h2>
        <p>K provozu potřebujeme technické úložiště prohlížeče (přihlášení, postup v kalendáři a vaše volba cookies). To nevyžaduje souhlas. Analytické cookies (Google Analytics) používáme jen s vaším souhlasem, který uvidíte v liště dole na stránce a můžete ho odmítnout. Reklamní ani remarketingové cookies nepoužíváme.</p>

        <h2>VII. Vaše práva</h2>
        <p>Máte právo na přístup k údajům, jejich opravu, výmaz, omezení zpracování, přenositelnost a právo vznést námitku. Souhlas s novinkami odvoláte kdykoli v sekci <i>Moje okénka</i> po přihlášení, nebo e-mailem na <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>. Výmaz všech údajů z kalendáře požádáte stejným e-mailem. Máte také právo podat stížnost u Úřadu pro ochranu osobních údajů (<a href="https://www.uoou.gov.cz" target="_blank" rel="noopener">uoou.gov.cz</a>).</p>

        <p className="muted">Aktualizováno dne 30. 11. 2026 · <a href={SHOP} target="_blank" rel="noopener">OROOM Brno</a></p>
      </div>
    </main>
  );
}
