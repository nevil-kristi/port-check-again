import { cn } from "@/lib/utils";
import {
  FolderGit2,
  GraduationCap,
  HomeIcon,
  LightbulbIcon,
  Mail,
  MoreHorizontal,
  User,
} from 'lucide-react';
import { Dock, DockIcon, DockItem, DockLabel } from '@/components/animation/DockAnimation';
import { Link, useLocation } from "wouter";
import { useEffect, useState } from "react";
import FramerWrapper from "./animation/FramerWrapper";

const Navbar = () => {
  const data = [
    { title: 'Home', icon: <HomeIcon className='h-full w-full' />, href: '/' },
    { title: 'About', icon: <User className='h-full w-full' />, href: '/about' },
    { title: 'Skills', icon: <LightbulbIcon className='h-full w-full' />, href: '/skills' },
    { title: 'Education', icon: <GraduationCap className='h-full w-full' />, href: '/education' },
    { title: 'Projects', icon: <FolderGit2 className='h-full w-full' />, href: '/projects' },
    { title: 'Contact us', icon: <Mail className='h-full w-full' />, href: '/contact' },
    { title: 'More', icon: <MoreHorizontal className='h-full w-full' />, href: '/more' },
  ];

  const [scrolling, setScrolling] = useState(false);
  const [location] = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolling(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className={`fixed top-5 right-0 left-0 px-0 sm:px-5 m-auto w-full sm:w-fit bg-transparent z-[9999999] ${scrolling ? "hidden" : "block"}`}>
      <Dock className='items-end pb-3 rounded-full'>
        {data.map((item, idx) => (
          <Link href={item.href} key={idx}>
            <DockItem
              className={cn(
                "aspect-square rounded-full bg-gray-200 dark:bg-neutral-800",
                location === item.href && "bg-gray-100 !border !border-primary-sky"
              )}
            >
              <DockLabel>{item.title}</DockLabel>
              <DockIcon className={cn(location === item.href && "text-[#2f7df4]")}>
                {item.icon}
              </DockIcon>
            </DockItem>
          </Link>
        ))}
      </Dock>
    </div>
  );
};

export default Navbar;
