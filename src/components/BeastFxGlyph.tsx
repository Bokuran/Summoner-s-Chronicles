import type {FxMotif} from './beastBattleFx';

const silhouettes:Record<FxMotif,React.ReactNode>={
 wave:<><path d="M8 63Q17 31 49 37T90 31Q90 62 66 72T8 63Z" fill="currentColor" fillOpacity=".4"/><path d="M8 55Q28 30 51 43T91 38M11 73Q32 56 53 65T91 57"/></>,
 leaf:<><path d="M20 76Q6 24 80 16 89 75 20 76Z" fill="currentColor" fillOpacity=".38"/><path d="M13 87 69 27M36 62 31 43M49 48 69 49"/></>,
 flame:<path d="M54 8Q73 31 65 48 80 46 81 33 99 73 68 88 25 99 17 71 12 53 35 33 31 51 44 54 55 37 54 8Z M48 56Q29 81 52 85 75 81 59 66 56 61 48 56Z" fill="currentColor" fillOpacity=".46" fillRule="evenodd"/>,
 rune:<><circle cx="50" cy="50" r="40" strokeDasharray="5 5"/><path d="M50 14 82 66H18Z M50 33 64 51 50 72 36 51Z M50 72V87" fill="currentColor" fillOpacity=".25"/></>,
 crystal:<><path d="M50 7 77 42 61 86 28 74 21 38Z M50 7 45 46 61 86 M21 38 45 46 77 42" fill="currentColor" fillOpacity=".26"/><path d="M13 58 7 66 17 75 M85 26 91 33 84 39"/></>,
 bolt:<><path d="M62 7 19 57H47L36 92 83 41H56Z" fill="currentColor" fillOpacity=".66"/><path d="M15 23 8 39 18 35 M82 69 91 82 79 78"/></>,
 stone:<><path d="M14 68 24 49 38 62 50 22 68 44 82 51 90 71 73 83 23 82Z" fill="currentColor" fillOpacity=".31"/><path d="M50 22 50 61 39 72 48 83 M50 61 65 64 82 51 M13 88H88"/></>,
 wind:<><path d="M9 42H65Q88 42 86 27 85 16 70 20 M6 55H82Q101 57 92 70 87 78 73 75 M17 68H56Q68 74 59 84 54 91 44 85" strokeWidth="5"/></>,
 vine:<><path d="M15 90Q25 50 55 48 94 45 86 20 81 8 66 15 58 22 68 30 M36 60Q23 31 12 43 11 58 36 60Z M56 49Q55 73 77 71 82 60 56 49Z" fill="currentColor" fillOpacity=".23"/><path d="m27 72 19 3m27-31 2 12"/></>,
 moon:<><path d="M67 13Q26 21 28 57 35 90 78 72 54 98 27 84 1 65 15 36 30 12 67 13Z" fill="currentColor" fillOpacity=".66"/><path d="M72 24V51M59 37H85"/></>,
 ice:<><path d="M37 88 29 43 48 10 61 38 78 24 85 59 69 87Z" fill="currentColor" fillOpacity=".34"/><path d="M48 10 49 69 37 88 M78 24 62 69 69 87 M29 43 49 69 85 59"/></>,
 snow:<><path d="M50 7V93 M13 29 87 71 M13 71 87 29 M41 17 50 25 59 17 M41 83 50 75 59 83 M18 42 30 39 29 25 M71 75 70 61 82 58 M18 58 30 61 29 75 M71 25 70 39 82 42"/><circle cx="50" cy="50" r="10" fill="currentColor" fillOpacity=".45"/></>,
 lava:<><path d="M21 80 27 60 45 54 53 28 68 50 84 56 90 82Z" fill="currentColor" fillOpacity=".4"/><path d="M52 30 52 51 39 65 35 80 M52 51 58 70 73 77 M30 47 19 26 33 32Z M66 32 80 17 76 37Z"/></>,
 shadow:<><path d="M8 51Q50 12 92 51 50 89 8 51Z" fill="currentColor" fillOpacity=".22"/><path d="M50 28Q65 51 50 74 35 51 50 28Z" fill="currentColor" fillOpacity=".65"/><path d="M14 28 35 18 M65 84 86 73"/></>,
 metal:<><path d="M14 38H86L79 55 60 60 55 72 71 83H29L45 72 40 59 25 55Z" fill="currentColor" fillOpacity=".37"/><path d="M21 45H75M51 9 55 22 M29 15 36 26 M76 21 69 28"/></>,
 sun:<><circle cx="50" cy="50" r="20" fill="currentColor" fillOpacity=".45"/><path d="M50 8V22 M50 78V92 M8 50H22 M78 50H92 M20 20 30 30 M70 70 80 80 M20 80 30 70 M70 30 80 20" strokeWidth="5"/></>,
 claw:<><path d="M18 80Q60 62 77 16 79 62 18 80Z M10 69Q46 51 65 13 61 54 10 69Z M30 89Q74 72 88 32 90 75 30 89Z" fill="currentColor" fillOpacity=".65"/></>,
 horn:<><path d="M15 77Q62 69 70 17 92 51 79 73 65 89 27 87Z" fill="currentColor" fillOpacity=".46"/><path d="M41 78 43 69 M59 70 57 61 M72 56 67 49"/></>,
 fang:<><path d="M13 35Q52 12 87 31L79 42 67 36 59 53 48 40 37 51 29 42 21 53Z M13 68Q52 91 87 72L79 61 67 67 59 50 48 63 37 52 29 61 21 50Z" fill="currentColor" fillOpacity=".43"/></>,
 feather:<><path d="M17 82Q35 17 87 11 83 61 31 73Z" fill="currentColor" fillOpacity=".32"/><path d="M12 90 77 22 M37 64 35 42 M48 52 69 49 M60 39 60 29"/></>,
 void:<><circle cx="50" cy="50" r="31" fill="currentColor" fillOpacity=".2" strokeDasharray="13 7"/><path d="M19 76Q4 27 50 19 78 17 83 43 88 70 58 76 30 80 31 54 31 36 50 39 65 41 61 55" strokeWidth="5"/></>,
};

export function BeastFxGlyph({motif,className}:{motif:FxMotif;className:string}){
 return <svg className={className} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{silhouettes[motif]}</svg>;
}
