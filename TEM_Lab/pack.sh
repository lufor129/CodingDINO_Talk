set -e
./node_modules/.bin/esbuild app.js --bundle --minify --legal-comments=inline --outfile=bundle.js
python3 -c 'open("TEM_Lab.html","w").write(open("layout.html").read().replace("/*APP*/",open("bundle.js").read().replace("</script","<\\/script")))'
