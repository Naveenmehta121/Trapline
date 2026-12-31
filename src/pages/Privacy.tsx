import { Link } from 'react-router-dom';
import { Page, useTitle } from '../components/ui';

export default function Privacy() {
  useTitle('Privacy');
  return (
    <Page className="prose">
      <h1>Privacy</h1>
      <p className="lead">Trapline has no ads and no tracking. You can learn your first five lines without an account.</p>
      <h2>Your progress</h2>
      <p>Your progress, streak and settings are stored only in your browser. They are never sent to us, even when you are logged in.</p>
      <h2>With an account</h2>
      <p>We keep your name and your email address so that you can log in. Google Firebase stores them for us and handles your password, which we never see. Firebase also notes the internet address and the time of your logins to keep accounts safe.</p>
      <h2>Delete your data</h2>
      <p>Open <Link to="/progress">your profile</Link> and choose Delete my account or Erase progress. Both work at once.</p>
      <h2>Hosting</h2>
      <p>The company that hosts this site may log internet addresses for security.</p>
    </Page>
  );
}
