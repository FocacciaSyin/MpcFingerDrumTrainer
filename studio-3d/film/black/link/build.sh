set -eu
file=src/examples/flagship/link.blood
events=$(jq -r '[.[]|.frame as $f|.pads[]|"(\($f),\( . ))"]|join(",")' /film/events.json)
sed -n '/    let cream = /,/^}/ { /^}/!p; }' /art/aftertouch.blood | sed 's/let events = hits()/let events = r.events.view_of()/' >/tmp/mpc
sed -e '/\/\/ MPC/r /tmp/mpc' -e "s@// EVENTS@$events@" /art/link/link.blood >"$file"
./scripts/bloodshot verify link >/film/build.log 2>&1 || { head -32 /film/build.log; exit 1; }
tail -2 /film/build.log
if [ "${1:-}" = lesson ]; then
    target/link --stills /film/lesson --at f120,f141,f166,f167 --size 1280x720 --scale 1
else
    target/link --stills /film/key --at f0,f19,f25,f36,f54,f61,f74,f115,f168,f173,f264,f404,f445 --size 640x360 --scale 1
fi
