/* eslint-env browser */
/* labels below are bound to their controls with htmlFor */
/* eslint-disable jsx-a11y/label-has-associated-control */
import React, { useEffect, useState } from 'react';
import { Link } from 'gatsby';
import Layout from '../../layout';
import SEO from '../../components/seo';
import config from '../../config';
import { PLATFORMS, STATUSES } from '../../utils/games';

const Field = ({
  label, name, help, required = false, textarea = false, placeholder = '', defaultValue,
}) => (
  <div className="field">
    <label className="label" htmlFor={`f-${name}`}>
      {label}{required && <span className="has-text-danger"> *</span>}
    </label>
    <div className="control">
      {textarea ? (
        <textarea id={`f-${name}`} name={name} className="textarea" rows="5" required={required} placeholder={placeholder} defaultValue={defaultValue} />
      ) : (
        <input id={`f-${name}`} name={name} className="input" type="text" required={required} placeholder={placeholder} defaultValue={defaultValue} />
      )}
    </div>
    {help && <p className="help">{help}</p>}
  </div>
);

const SubmitGame = () => {
  const [ kind, setKind ] = useState('original');
  const [ state, setState ] = useState('idle'); // idle | sending | sent | error
  const [ updateFor, setUpdateFor ] = useState('');

  useEffect(() => {
    setUpdateFor(new URLSearchParams(window.location.search).get('update') || '');
  }, []);

  const isTranslation = kind === 'translation';

  const onSubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const body = new URLSearchParams();
    // checkboxes with the same name are joined into one value
    [ ...new Set(form.keys()) ].forEach((key) => body.set(key, form.getAll(key).join(', ')));
    setState('sending');
    try {
      // Apps Script sends no CORS headers: the response is opaque,
      // so only network errors can be detected
      await fetch(config.gamesFormUrl, { method: 'POST', mode: 'no-cors', body });
      setState('sent');
      window.scrollTo(0, 0);
    } catch (e) {
      setState('error');
    }
  };

  if (state === 'sent') {
    return (
      <Layout>
        <main className="mx-4">
          <SEO title="Заявку надіслано" />
          <div className="notification is-success is-light">
            <p className="title is-4">Дякуємо!</p>
            <p>Заявку отримано. Ми переглянемо її і додамо твір до каталогу.</p>
          </div>
          <div className="buttons">
            <Link className="button" to="/games/">До каталогу</Link>
            <button type="button" className="button is-text" onClick={() => setState('idle')}>Подати ще одну заявку</button>
          </div>
        </main>
      </Layout>
    );
  }

  return (
    <Layout>
      <main className="mx-4">
        <SEO
          title="Подати заявку до каталогу"
          description="Запропонуйте твір інтерактивної літератури українською мовою для каталогу"
          path="/games/submit/"
        />
        <nav className="breadcrumb is-small" aria-label="breadcrumbs">
          <ul>
            <li><Link to="/games/">Каталог творів</Link></li>
            <li className="is-active"><Link to="/games/submit/" aria-current="page">Подати заявку</Link></li>
          </ul>
        </nav>
        <h1 className="title">{updateFor ? 'Оновлення даних про твір' : 'Подати заявку до каталогу'}</h1>
        <div className="content is-family-secondary">
          <p>
            До каталогу потрапляють твори інтерактивної літератури
            {' '}<strong>українською мовою</strong>:
            оригінальні твори, переклади українською та книги-ігри (зокрема паперові).
          </p>
          <p>Ви можете запропонувати як власний твір, так і твір іншого автора.</p>
        </div>

        {!config.gamesFormUrl && (
          <div className="notification is-warning is-light">Форма тимчасово не працює.</div>
        )}
        {state === 'error' && (
          <div className="notification is-danger is-light">
            Не вдалося надіслати заявку. Перевірте з’єднання з інтернетом і спробуйте ще раз.
          </div>
        )}

        <form className="box" onSubmit={onSubmit}>
          {updateFor && <input type="hidden" name="update_for" value={updateFor} />}
          {/* honeypot: hidden from people, bots fill it in */}
          <div className="is-hidden" aria-hidden="true">
            <label htmlFor="f-website">Не заповнюйте це поле</label>
            <input id="f-website" name="website" type="text" tabIndex="-1" autoComplete="off" />
          </div>

          <div className="field">
            <div className="control">
              <label className="radio mr-4" htmlFor="kind-original">
                <input id="kind-original" type="radio" name="kind" value="original" checked={!isTranslation} onChange={() => setKind('original')} />
                {' '}Оригінальний твір
              </label>
              <label className="radio" htmlFor="kind-translation">
                <input id="kind-translation" type="radio" name="kind" value="translation" checked={isTranslation} onChange={() => setKind('translation')} />
                {' '}Переклад українською
              </label>
            </div>
          </div>

          <Field
            key={updateFor}
            label="Назва"
            name="title"
            required
            defaultValue={updateFor}
            help={isTranslation ? 'Назва перекладу українською' : null}
          />
          {!isTranslation && <Field label="Автор(и)" name="authors" required help="Через кому, якщо кілька" />}

          {isTranslation && (
            <fieldset className="box has-background-info-light">
              <legend className="label">Оригінал</legend>
              <Field label="Оригінальна назва" name="original_title" required />
              <Field label="Автор(и) оригіналу" name="original_authors" required help="Через кому, якщо кілька" />
              <Field label="Посилання на оригінал" name="original_url" placeholder="https://" help="IFDB, itch.io або сайт автора" />
              <Field label="Перекладач(і)" name="translators" required help="Через кому, якщо кілька" />
            </fieldset>
          )}

          <div className="columns">
            <div className="column"><Field label="Рік" name="year" placeholder="2025" /></div>
            <div className="column"><Field label="Рушій" name="engine" placeholder="Atrament, Twine, Ink, Inform…" /></div>
          </div>

          <div className="field">
            <span className="label">Платформи</span>
            <div className="control">
              {Object.entries(PLATFORMS).map(([ value, label ]) => (
                <label key={value} className="checkbox mr-4" htmlFor={`p-${value}`}>
                  <input id={`p-${value}`} type="checkbox" name="platforms" value={value} /> {label}
                </label>
              ))}
            </div>
          </div>

          <Field label="Жанри" name="genres" placeholder="детектив, фентезі, хорор…" help="Через кому" />

          <div className="field">
            <label className="label" htmlFor="f-status">Стан</label>
            <div className="control">
              <div className="select">
                <select id="f-status" name="status" defaultValue="complete">
                  {Object.entries(STATUSES).map(([ value, label ]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <Field label="Опис" name="description" textarea required help="Кілька речень про сюжет і особливості твору" />
          <Field label="Посилання" name="links" textarea required placeholder={'https://…\nhttps://…'} help="Де грати, завантажити або купити, по одному в рядку" />
          <Field label="Обкладинка" name="cover" placeholder="https://" help="Посилання на зображення, якщо є" />
          <Field label="Як з вами зв’язатися" name="contact" placeholder="e-mail, Telegram чи Discord" help="Це не обов’язково. Виключно на випадок, якщо будуть питання" />
          <Field label="Коментар" name="comment" textarea />
          <div className="field">
            <div className="control">
              <button type="submit" className={`button is-primary ${state === 'sending' ? 'is-loading' : ''}`} disabled={!config.gamesFormUrl || state === 'sending'}>
                Надіслати заявку
              </button>
            </div>
          </div>
        </form>
      </main>
    </Layout>
  );
};

export default SubmitGame;
