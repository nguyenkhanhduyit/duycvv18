import { useNavigate } from 'react-router-dom';
import { isPublicHomePath } from '../../i18n/localePaths.js';
import { useLocalePath } from '../../hooks/useLocalePath.js';
import { useLocation } from 'react-router-dom';
import { rememberHomeSection, scrollToSection } from '../../utils/scrollToSection.js';

export default function SectionLink({ sectionId, children, className = '', onAfterClick, ...props }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const lp = useLocalePath();
  const homePath = lp('/');

  const handleClick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();

    if (isPublicHomePath(pathname)) {
      if (scrollToSection(sectionId)) {
        rememberHomeSection(sectionId);
      }
    } else {
      navigate(homePath, { state: { scrollTo: sectionId } });
    }

    onAfterClick?.();
  };

  return (
    <a href={`${homePath}#${sectionId}`} className={className} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}
