import { Github, Instagram, Linkedin } from 'lucide-react';
import Threads from '../Threads';

const socialLinks = [
    { label: 'Threads', href: 'https://www.threads.net/@stephen_acts6v8', icon: Threads },
    {
        label: 'LinkedIn',
        href: 'https://www.linkedin.com/in/seonghoon-kim-5a36a0130/',
        icon: Linkedin,
    },
    { label: 'GitHub', href: 'https://github.com/chugue', icon: Github },
    { label: 'Instagram', href: 'https://www.instagram.com/stephen_acts6v8/', icon: Instagram },
];

const Footer = () => {
    return (
        <footer className="mt-16 border-t">
            <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row">
                <p className="text-muted-foreground text-sm">
                    © {new Date().getFullYear()} Stephen&apos;s 기술블로그
                </p>
                <div className="flex items-center gap-1">
                    {socialLinks.map(({ label, href, icon: Icon }) => (
                        <a
                            key={label}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={label}
                            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex size-10 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <Icon className={label === 'Threads' ? 'h-4 w-4' : 'h-5 w-5'} />
                        </a>
                    ))}
                </div>
            </div>
        </footer>
    );
};

export default Footer;
