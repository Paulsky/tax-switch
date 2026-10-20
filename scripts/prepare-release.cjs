const { read, validateVersions } = require( './version.cjs' );

const version = JSON.parse( read( 'package.json' ) ).version;
const tag = process.argv[ 2 ];

if ( tag !== `v${ version }` ) {
	throw new Error( `Expected release tag v${ version }, received ${ tag }.` );
}

validateVersions( version );

const section = read( 'CHANGELOG.md' )
	.split( /^## /m )
	.find( ( entry ) => entry.startsWith( `[${ version }] - ` ) );
const notes = section?.split( '\n' ).slice( 1 ).join( '\n' ).trim();

if ( ! notes ) {
	throw new Error( `Missing changelog entry for ${ version }.` );
}

process.stdout.write( `${ notes }\n` );
