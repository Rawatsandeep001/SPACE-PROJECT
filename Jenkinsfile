
pipeline {
    agent any

    parameters {
        booleanParam(
            name: 'FORCE_ROLLBACK_TEST',
            defaultValue: false,
            description: 'Force one health-check failure to test automatic rollback'
        )
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
    }

    environment {
        DOCKER_REGISTRY = '192.168.73.128:8082'
    }

    stages {

        stage('Git Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Maven Build and Test') {
            steps {
                dir('backend') {
                    sh 'mvn -B clean verify'
                }
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    set -eu

                    docker build \
                        -f backend/Dockerfile \
                        -t "$DOCKER_REGISTRY/space-science-backend:$BUILD_NUMBER" \
                        backend

                    docker build \
                        -f Dockerfile \
                        -t "$DOCKER_REGISTRY/space-science-frontend:$BUILD_NUMBER" \
                        .
                '''
            }
        }

        stage('Docker Push to Nexus') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'nexus-docker-creds',
                        usernameVariable: 'NEXUS_USERNAME',
                        passwordVariable: 'NEXUS_PASSWORD'
                    )
                ]) {
                    sh '''
                        set -eu
                        set +x

                        printf '%s' "$NEXUS_PASSWORD" | \
                            docker login "$DOCKER_REGISTRY" \
                            -u "$NEXUS_USERNAME" \
                            --password-stdin

                        docker push \
                            "$DOCKER_REGISTRY/space-science-backend:$BUILD_NUMBER"

                        docker push \
                            "$DOCKER_REGISTRY/space-science-frontend:$BUILD_NUMBER"
                    '''
                }
            }
        }

        stage('Deploy with Docker Compose') {
            steps {
                script {

                    def backendImage = sh(
                        script: "docker inspect --format='{{.Config.Image}}' space-project-backend-1",
                        returnStdout: true
                    ).trim()

                    def frontendImage = sh(
                        script: "docker inspect --format='{{.Config.Image}}' space-project-frontend-1",
                        returnStdout: true
                    ).trim()

                    def backendTag = backendImage.substring(
                        backendImage.lastIndexOf(':') + 1
                    )

                    def frontendTag = frontendImage.substring(
                        frontendImage.lastIndexOf(':') + 1
                    )

                    if (backendTag != frontendTag) {
                        error('Backend and frontend image versions do not match!')
                    }

                    env.PREVIOUS_IMAGE_TAG = backendTag
                    env.DEPLOYMENT_STARTED = 'true'

                    echo "Previous working version: ${env.PREVIOUS_IMAGE_TAG}"
                    echo "New deployment version: ${env.BUILD_NUMBER}"

                    withCredentials([
                        string(
                            credentialsId: 'space-db-password',
                            variable: 'DB_PASSWORD'
                        )
                    ]) {
                        sh '''
                            set -eu
                            umask 077

                            printf '%s\n' \
                                'POSTGRES_DB=space_science' \
                                'POSTGRES_USER=space_user' \
                                "POSTGRES_PASSWORD=$DB_PASSWORD" > .env

                            export IMAGE_TAG="$BUILD_NUMBER"

                            docker compose \
                                -p space-project \
                                --env-file .env \
                                -f docker-compose.yml \
                                up -d --pull always
                        '''
                    }
                }
            }
        }

        stage('Application Health Check') {
            steps {
                script {
                    if (params.FORCE_ROLLBACK_TEST) {
                        error('Intentional failure: testing automatic rollback')
                    }
                }

                sh '''
                    set -eu

                    echo "Checking Space Science application..."

                    for attempt in $(seq 1 30); do

                        if curl -fsS http://localhost/api/contact >/dev/null; then
                            echo "Application health check successful!"
                            exit 0
                        fi

                        echo "Attempt $attempt: Application not ready."
                        sleep 5
                    done

                    echo "Application health check failed."

                    docker compose -p space-project ps

                    docker compose -p space-project \
                        logs --tail=60 backend || true

                    exit 1
                '''
            }
        }
    }

    post {

        success {
            echo 'Space Science CI/CD pipeline completed successfully!'
        }

        failure {
            script {

                if (env.DEPLOYMENT_STARTED == 'true' &&
                    env.PREVIOUS_IMAGE_TAG?.trim()) {

                    echo "Rolling back to version ${env.PREVIOUS_IMAGE_TAG}"

                    withCredentials([
                        string(
                            credentialsId: 'space-db-password',
                            variable: 'DB_PASSWORD'
                        )
                    ]) {

                        sh '''
                            set -eu
                            umask 077

                            printf '%s\n' \
                                'POSTGRES_DB=space_science' \
                                'POSTGRES_USER=space_user' \
                                "POSTGRES_PASSWORD=$DB_PASSWORD" > .env

                            export IMAGE_TAG="$PREVIOUS_IMAGE_TAG"

                            docker compose \
                                -p space-project \
                                --env-file .env \
                                -f docker-compose.yml \
                                up -d --pull always
                        '''
                    }

                    sh '''
                        set -eu

                        echo "Checking rollback health..."

                        for attempt in $(seq 1 30); do

                            if curl -fsS http://localhost/api/contact >/dev/null; then
                                echo "Rollback successful!"
                                exit 0
                            fi

                            echo "Rollback attempt $attempt..."
                            sleep 5
                        done

                        echo "WARNING: Rollback health check failed."

                        docker compose -p space-project ps

                        docker compose -p space-project \
                            logs --tail=60 backend || true

                        exit 1
                    '''

                } else {
                    echo 'Rollback skipped: deployment was not started or previous version is unavailable.'
                }
            }
        }

        cleanup {
            sh 'rm -f .env || true'
        }
    }
}

